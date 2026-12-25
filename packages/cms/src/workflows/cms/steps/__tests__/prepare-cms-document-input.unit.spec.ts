import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsDocumentInputInput,
  type PrepareCmsDocumentInputOutput,
  prepareCmsDocumentInputStep,
} from "../prepare-cms-document-input"
import type { Config } from "../../../../lib/config/types/config"
import type { TakenValues } from "../../types/taken-values"
import { FieldType } from "../../../../lib/config/admin-shared/constants/field-type"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/** What a new post stores for the fields its body leaves out. */
const LEFT_OUT = {
  title: null,
  slug: null,
  reading_time: null,
  featured: false,
  published_on: null,
  layout: "standard",
  status: null,
  keywords: null,
  cover: null,
  gallery: null,
  notes: null,
  body: null,
  related_post_id: null,
  tag_ids: null,
  author_id: null,
  excerpt: null,
  product_ids: null,
}

/**
 * Runs the step on the post collection, as the admin `user_1`.
 *
 * @param document - The submitted values.
 * @param takenValues - The unique values live posts hold.
 * @param config - The CMS config, or the test config when left out.
 * @param stored - The stored document, for an edit.
 * @returns The step's output.
 */
const runStep = async (
  document: Record<string, unknown>,
  takenValues: TakenValues = {},
  config?: Config,
  stored?: Record<string, unknown>
): Promise<PrepareCmsDocumentInputOutput> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(config ?? buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = prepareCmsDocumentInputStep as unknown as (
    stepInput: PrepareCmsDocumentInputInput,
    context: { container: typeof container }
  ) => Promise<{ output: PrepareCmsDocumentInputOutput }>

  return (
    await invoke(
      {
        collection: "post",
        actor_id: "user_1",
        document,
        taken_values: takenValues,
        stored,
      },
      { container }
    )
  ).output
}

describe("prepareCmsDocumentInputStep", () => {
  it("fills an empty slug from its source", async () => {
    const { field_values, filled_slugs } = await runStep({
      title: "Tomato soup",
      notes: "Simmer",
    })

    expect(filled_slugs).toEqual(["slug"])
    expect(field_values).toEqual({
      ...LEFT_OUT,
      title: "Tomato soup",
      slug: "tomato-soup",
      notes: "Simmer",
    })
  })

  it("adds the first free suffix to a taken slug", async () => {
    const { field_values } = await runStep(
      { title: "Soup", slug: "" },
      { slug: ["soup", "soup-2", "soup-pie"] }
    )

    expect(field_values.slug).toBe("soup-3")
  })

  it("builds the slug with the field's own transform", async () => {
    const config = buildTestConfig()
    config.collections[0].fields!.slug = {
      type: FieldType.SLUG,
      label: "Slug",
      from: "title",
      serverTransform: (text) => `post-${text.length}`,
    }

    const { field_values } = await runStep(
      { title: "Soup" },
      { slug: ["post-4"] },
      config
    )

    expect(field_values.slug).toBe("post-4-2")
  })

  it("keeps a submitted slug", async () => {
    const { field_values, filled_slugs } = await runStep(
      { title: "Soup", slug: "my-soup" },
      { slug: ["my-soup"] }
    )

    expect(field_values.slug).toBe("my-soup")
    expect(filled_slugs).toEqual([])
  })

  it("leaves the slug empty when its source gives none", async () => {
    const { field_values, filled_slugs } = await runStep({ title: "!!!" })

    expect(field_values.slug).toBeNull()
    expect(filled_slugs).toEqual([])
  })

  it("stamps the actor as author, apart from the values", async () => {
    const prepared = await runStep({ notes: "Simmer" })

    expect(prepared).toEqual({
      field_values: { ...LEFT_OUT, notes: "Simmer" },
      areas: {},
      filled_slugs: [],
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
    })
  })

  it("stamps only the editor on an edit", async () => {
    const prepared = await runStep({ notes: "Simmer" }, {}, undefined, {
      id: "tpost_1",
      title: "Soup",
      slug: "soup",
    })

    expect(prepared).toEqual({
      field_values: { notes: "Simmer" },
      areas: {},
      filled_slugs: [],
      mostra_updated_by: "user_1",
    })
  })

  it("fills a slug sent empty on an edit from the stored source", async () => {
    const { field_values } = await runStep(
      { slug: null },
      { slug: ["soup"] },
      undefined,
      { id: "tpost_1", title: "Soup", slug: "soup" }
    )

    expect(field_values.slug).toBe("soup-2")
  })

  it("fills a slug stored empty when the edit sends its source", async () => {
    const { field_values, filled_slugs } = await runStep(
      { title: "Pie" },
      { slug: ["pie"] },
      undefined,
      { id: "tpost_1", title: null, slug: null }
    )

    expect(field_values).toEqual({ title: "Pie", slug: "pie-2" })
    expect(filled_slugs).toEqual(["slug"])
  })

  it("fills a slug stored empty from the stored source when the edit sends neither", async () => {
    const { field_values, filled_slugs } = await runStep(
      { notes: "Simmer" },
      { slug: ["soup"] },
      undefined,
      { id: "tpost_1", title: "Soup", slug: null }
    )

    expect(field_values).toEqual({ notes: "Simmer", slug: "soup-2" })
    expect(filled_slugs).toEqual(["slug"])
  })

  it("leaves a slug stored empty without a source, or when the edit empties the source", async () => {
    const withoutSource = await runStep({ notes: "Simmer" }, {}, undefined, {
      id: "tpost_1",
      title: null,
      slug: null,
    })
    const emptiedSource = await runStep({ title: null }, {}, undefined, {
      id: "tpost_1",
      title: "Soup",
      slug: null,
    })

    expect(withoutSource.field_values).toEqual({ notes: "Simmer" })
    expect(emptiedSource.field_values).toEqual({ title: null })
  })

  it("leaves a slug the edit does not send as stored", async () => {
    const { field_values } = await runStep({ title: "Pie" }, {}, undefined, {
      id: "tpost_1",
      title: "Soup",
      slug: "soup",
    })

    expect(field_values).toEqual({ title: "Pie" })
  })

  it("keeps the areas the body holds apart from the values", async () => {
    const sections = [{ mostra_block_type: "card_grid", title: "Chop" }]

    const prepared = await runStep({ notes: "Simmer", sections })

    expect(prepared.field_values).toEqual({ ...LEFT_OUT, notes: "Simmer" })
    expect(prepared.areas).toEqual({ sections })
  })

  it("keeps a default the editor emptied, sent as null", async () => {
    const { field_values } = await runStep({ notes: "Simmer", layout: null })

    expect(field_values.layout).toBeNull()
  })

  it("stores what the config gives, not the model's default", async () => {
    const config = buildTestConfig()
    // The model's own default of this column is "standard".
    config.collections[0].fields!.layout = {
      type: FieldType.SELECT,
      label: "Layout",
      options: [{ value: "standard", label: "Standard" }],
      serverValidation: z.string(),
    }

    const { field_values } = await runStep({ notes: "Simmer" }, {}, config)

    expect(field_values.layout).toBeNull()
  })

  it("builds the slug from the source's default, with the first free suffix", async () => {
    const config = buildTestConfig()
    Object.assign(config.collections[0].fields!.title, {
      defaultValue: "Daily soup",
    })

    const { field_values, filled_slugs } = await runStep(
      { notes: "Simmer" },
      { slug: ["daily-soup"] },
      config
    )

    expect(field_values).toMatchObject({
      title: "Daily soup",
      slug: "daily-soup-2",
    })
    expect(filled_slugs).toEqual(["slug"])
  })

  it("gives a new block of a stored document its defaults, and a stored one nothing", async () => {
    const config = buildTestConfig()
    const cardGrid = config.blocks!.find(({ slug }) => slug === "card_grid")!
    Object.assign(cardGrid.fields!.title, { defaultValue: "Next" })
    const stored = {
      id: "tpost_1",
      title: "Soup",
      slug: "soup",
      sections: [
        { id: "tcgrid_1", mostra_block_type: "card_grid", title: null },
      ],
    }

    const { field_values, areas } = await runStep(
      {
        sections: [
          { id: "tcgrid_1", mostra_block_type: "card_grid" },
          { mostra_block_type: "card_grid" },
        ],
      },
      {},
      config,
      stored
    )

    expect(field_values).toEqual({})
    expect(areas.sections).toEqual([
      { id: "tcgrid_1", mostra_block_type: "card_grid" },
      { mostra_block_type: "card_grid", title: "Next" },
    ])
  })
})
