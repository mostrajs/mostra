import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import {
  type PrepareCmsDocumentInputInput,
  type PrepareCmsDocumentInputOutput,
  prepareCmsDocumentInputStep,
} from "../prepare-cms-document-input"
import type { Config } from "../../../../lib/config/types/config"
import type { TakenValues } from "../../types/taken-values"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/** What a new recipe stores for the fields its body leaves out. */
const LEFT_OUT = {
  title: null,
  slug: null,
  servings: null,
  vegan: false,
  cooked_at: null,
  difficulty: "easy",
  status: null,
  labels: null,
  cover: null,
  gallery: null,
  notes: null,
  summary: null,
  related_recipe_id: null,
  tag_ids: null,
}

/**
 * Runs the step on the recipe collection, as the admin `user_1`.
 *
 * @param document - The submitted values.
 * @param taken - The unique values live recipes hold.
 * @param config - The CMS config; the step is loaded on its own when one is given, because the
 * registry is built once per module load.
 * @param stored - The stored document, for an edit.
 * @returns The step's output.
 */
const runStep = async (
  document: Record<string, unknown>,
  taken: TakenValues = {},
  config?: Config,
  stored?: Record<string, unknown>
): Promise<PrepareCmsDocumentInputOutput> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return { getConfig: () => config ?? buildTestConfig() }
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  let step = prepareCmsDocumentInputStep

  if (config) {
    jest.isolateModules(() => {
      step =
        require("../prepare-cms-document-input").prepareCmsDocumentInputStep
    })
  }

  const invoke = step as unknown as (
    stepInput: PrepareCmsDocumentInputInput,
    context: { container: typeof container }
  ) => Promise<{ output: PrepareCmsDocumentInputOutput }>

  return (
    await invoke(
      { collection: "recipe", actor_id: "user_1", document, taken, stored },
      { container }
    )
  ).output
}

describe("prepareCmsDocumentInputStep", () => {
  it("fills an empty slug from its source", async () => {
    const { values, filled_slugs } = await runStep({
      title: "Tomato soup",
      notes: "Simmer",
    })

    expect(filled_slugs).toEqual(["slug"])
    expect(values).toEqual({
      ...LEFT_OUT,
      title: "Tomato soup",
      slug: "tomato-soup",
      notes: "Simmer",
    })
  })

  it("adds the first free suffix to a taken slug", async () => {
    const { values } = await runStep(
      { title: "Soup", slug: "" },
      { slug: ["soup", "soup-2", "soup-pie"] }
    )

    expect(values.slug).toBe("soup-3")
  })

  it("builds the slug with the field's own transform", async () => {
    const config = buildTestConfig()
    config.collections[0].fields!.slug = {
      type: "slug",
      label: "Slug",
      from: "title",
      serverTransform: (text) => `recipe-${text.length}`,
    }

    const { values } = await runStep(
      { title: "Soup" },
      { slug: ["recipe-4"] },
      config
    )

    expect(values.slug).toBe("recipe-4-2")
  })

  it("keeps a submitted slug", async () => {
    const { values, filled_slugs } = await runStep(
      { title: "Soup", slug: "my-soup" },
      { slug: ["my-soup"] }
    )

    expect(values.slug).toBe("my-soup")
    expect(filled_slugs).toEqual([])
  })

  it("leaves the slug empty when its source gives none", async () => {
    const { values, filled_slugs } = await runStep({ title: "!!!" })

    expect(values.slug).toBeNull()
    expect(filled_slugs).toEqual([])
  })

  it("stamps the actor as author, apart from the values", async () => {
    const prepared = await runStep({ notes: "Simmer" })

    expect(prepared).toEqual({
      values: { ...LEFT_OUT, notes: "Simmer" },
      areas: {},
      filled_slugs: [],
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
    })
  })

  it("stamps only the editor on an edit", async () => {
    const prepared = await runStep({ notes: "Simmer" }, {}, undefined, {
      id: "trec_1",
      title: "Soup",
      slug: "soup",
    })

    expect(prepared).toEqual({
      values: { notes: "Simmer" },
      areas: {},
      filled_slugs: [],
      mostra_updated_by: "user_1",
    })
  })

  it("fills a slug sent empty on an edit from the stored source", async () => {
    const { values } = await runStep(
      { slug: null },
      { slug: ["soup"] },
      undefined,
      { id: "trec_1", title: "Soup", slug: "soup" }
    )

    expect(values.slug).toBe("soup-2")
  })

  it("fills a slug stored empty when the edit sends its source", async () => {
    const { values, filled_slugs } = await runStep(
      { title: "Pie" },
      { slug: ["pie"] },
      undefined,
      { id: "trec_1", title: null, slug: null }
    )

    expect(values).toEqual({ title: "Pie", slug: "pie-2" })
    expect(filled_slugs).toEqual(["slug"])
  })

  it("fills a slug stored empty from the stored source when the edit sends neither", async () => {
    const { values, filled_slugs } = await runStep(
      { notes: "Simmer" },
      { slug: ["soup"] },
      undefined,
      { id: "trec_1", title: "Soup", slug: null }
    )

    expect(values).toEqual({ notes: "Simmer", slug: "soup-2" })
    expect(filled_slugs).toEqual(["slug"])
  })

  it("leaves a slug stored empty without a source, or when the edit empties the source", async () => {
    const withoutSource = await runStep({ notes: "Simmer" }, {}, undefined, {
      id: "trec_1",
      title: null,
      slug: null,
    })
    const emptiedSource = await runStep({ title: null }, {}, undefined, {
      id: "trec_1",
      title: "Soup",
      slug: null,
    })

    expect(withoutSource.values).toEqual({ notes: "Simmer" })
    expect(emptiedSource.values).toEqual({ title: null })
  })

  it("leaves a slug the edit does not send as stored", async () => {
    const { values } = await runStep({ title: "Pie" }, {}, undefined, {
      id: "trec_1",
      title: "Soup",
      slug: "soup",
    })

    expect(values).toEqual({ title: "Pie" })
  })

  it("keeps the areas the body holds apart from the values", async () => {
    const sections = [{ mostra_block_type: "step", heading: "Chop" }]

    const prepared = await runStep({ notes: "Simmer", sections })

    expect(prepared.values).toEqual({ ...LEFT_OUT, notes: "Simmer" })
    expect(prepared.areas).toEqual({ sections })
  })

  it("keeps a default the editor emptied, sent as null", async () => {
    const { values } = await runStep({ notes: "Simmer", difficulty: null })

    expect(values.difficulty).toBeNull()
  })

  it("stores what the config gives, not the model's default", async () => {
    const config = buildTestConfig()
    // The model's own default of this column is "easy".
    config.collections[0].fields!.difficulty = {
      type: "select",
      label: "Difficulty",
      options: [{ value: "easy", label: "Easy" }],
      serverValidation: z.string(),
    }

    const { values } = await runStep({ notes: "Simmer" }, {}, config)

    expect(values.difficulty).toBeNull()
  })

  it("builds the slug from the source's default, with the first free suffix", async () => {
    const config = buildTestConfig()
    Object.assign(config.collections[0].fields!.title, {
      defaultValue: "Daily soup",
    })

    const { values, filled_slugs } = await runStep(
      { notes: "Simmer" },
      { slug: ["daily-soup"] },
      config
    )

    expect(values).toMatchObject({
      title: "Daily soup",
      slug: "daily-soup-2",
    })
    expect(filled_slugs).toEqual(["slug"])
  })

  it("gives a new block of a stored document its defaults, and a stored one nothing", async () => {
    const config = buildTestConfig()
    const step = config.blocks!.find(({ slug }) => slug === "step")!
    Object.assign(step.fields!.heading, { defaultValue: "Next" })
    const stored = {
      id: "trec_1",
      title: "Soup",
      slug: "soup",
      sections: [{ id: "tstep_1", mostra_block_type: "step", heading: null }],
    }

    const { values, areas } = await runStep(
      {
        sections: [
          { id: "tstep_1", mostra_block_type: "step" },
          { mostra_block_type: "step" },
        ],
      },
      {},
      config,
      stored
    )

    expect(values).toEqual({})
    expect(areas.sections).toEqual([
      { id: "tstep_1", mostra_block_type: "step" },
      { mostra_block_type: "step", heading: "Next" },
    ])
  })
})
