import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { buildReadPlacement } from "../../../../lib/document/read-document/build-read-placement"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { CMS_MODULE } from "../../../../modules/cms"
import {
  type ValidateCmsDocumentInput,
  validateCmsDocumentStep,
} from "../validate-cms-document"
import type { CollectionConfig } from "../../../../lib/config/types/collection"
import type { Config } from "../../../../lib/config/types/config"
import type { LayoutTabConfig } from "../../../../lib/config/types/layout"
import type { DocumentError } from "../../../../lib/document/types/document-errors"
import type { TakenValues } from "../../types/taken-values"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds a rich text document of one paragraph, as a callout's body holds it.
 *
 * @param text - The paragraph's text.
 * @returns The document.
 */
const buildRichText = (text: string) => ({
  root: {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", text }] }],
  },
})

/**
 * Runs the step on the recipe collection.
 *
 * @param document - The values to check.
 * @param taken - The unique values live recipes hold.
 * @param config - The CMS config; the step is loaded on its own when one is given, because the
 * registry is built once per module load.
 * @param report - Whether the step returns the problems instead of throwing.
 * @param stored - The stored document, for an edit.
 * @param mode - The schema's mode, when the caller sets it.
 * @param areas - The areas the body holds.
 * @param collection - The collection's slug; the recipes by default.
 * @returns What the step resolves to.
 */
const runStep = async (
  document: Record<string, unknown>,
  taken: TakenValues = {},
  config?: Config,
  report?: boolean,
  stored?: Record<string, unknown>,
  mode?: "shape" | "publish",
  areas?: ValidateCmsDocumentInput["areas"],
  collection = "recipe"
) => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return { getConfig: () => config ?? buildTestConfig() }
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  let step = validateCmsDocumentStep

  if (config) {
    jest.isolateModules(() => {
      step = require("../validate-cms-document").validateCmsDocumentStep
    })
  }

  const invoke = step as unknown as (
    stepInput: ValidateCmsDocumentInput,
    context: { container: typeof container }
  ) => Promise<{ output: { errors: unknown[] } }>

  return invoke(
    { collection, document, taken, report, stored, mode, areas },
    { container }
  )
}

describe("validateCmsDocumentStep", () => {
  it("checks a new document of a collection without drafts as a publish", async () => {
    await expect(
      runStep(
        { name: "Spicy" },
        {},
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        "tag"
      )
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: expect.stringContaining("description"),
    })
  })

  it("checks a draft row of a collection without drafts as a publish", async () => {
    await expect(
      runStep(
        { name: "Spicy" },
        {},
        undefined,
        undefined,
        { id: "ttag_1", name: "Spicy", mostra_status: "draft" },
        undefined,
        undefined,
        "tag"
      )
    ).rejects.toMatchObject({ type: "invalid_data" })
  })

  it("passes a document that fits and holds no taken value", async () => {
    const { output } = await runStep(
      { title: "Soup", slug: "soup", notes: "Simmer" },
      { slug: ["soup-2"] }
    )

    expect(output).toEqual({ errors: [] })
  })

  it("refuses a value its field's validation schema rejects", async () => {
    await expect(
      runStep({ title: "ab", notes: "Simmer" })
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: "title: Use at least 3 characters",
    })
  })

  it("reports every problem instead of throwing in report mode", async () => {
    const { output } = await runStep(
      { title: "ab", slug: "soup", notes: "Simmer" },
      { slug: ["soup"] },
      undefined,
      true
    )

    expect(output.errors).toEqual([
      { path: "title", message: "Use at least 3 characters" },
      { path: "slug", message: '"soup" is used by another document' },
    ])
  })

  it("refuses the shape with a line per problem", async () => {
    await expect(
      runStep({ notes: "Simmer", servings: "four", mostra_status: "published" })
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: expect.stringContaining("mostra_status: Unknown field"),
    })
  })

  it("refuses a slug that is not in the slug format", async () => {
    await expect(
      runStep({ notes: "Simmer", slug: "Żurek" })
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: expect.stringContaining("slug:"),
    })
  })

  it("requires a slug that its source could not fill", async () => {
    const config = buildTestConfig()
    config.collections[0].fields!.slug = {
      type: "slug",
      label: "Slug",
      from: "title",
      serverValidation: z.string(),
    }

    await expect(
      runStep({ title: "日本語", notes: "Simmer" }, {}, config)
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: "slug: Required",
    })
  })

  it("refuses a taken unique value as a duplicate", async () => {
    await expect(
      runStep({ slug: "soup", notes: "Simmer" }, { slug: ["soup"] })
    ).rejects.toMatchObject({
      type: "duplicate_error",
      message: 'slug: "soup" is used by another document',
    })
  })

  it("leaves a stored unique value the body does not send out of the taken ones", async () => {
    await expect(
      runStep({ title: "Pie" }, { slug: ["soup"] }, undefined, false, {
        id: "trec_1",
        mostra_status: "draft",
        slug: "soup",
        notes: "Simmer",
      })
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  it("checks an edit over the stored values", async () => {
    const stored = {
      id: "trec_1",
      mostra_status: "draft",
      title: "Soup",
      slug: "soup",
      notes: "Simmer",
      extra: "kept",
    }

    await expect(
      runStep({ slug: "soup-pie" }, {}, undefined, false, stored)
    ).resolves.toMatchObject({ output: { errors: [] } })
    await expect(
      runStep({ notes: null }, {}, undefined, false, stored)
    ).rejects.toMatchObject({ message: "notes: Required" })
    await expect(
      runStep({ title: "ab" }, {}, undefined, false, stored)
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: "title: Use at least 3 characters",
    })
  })

  it("checks an edit over a stored rich text as its document, plain text included", async () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = { type: "richtext", label: "Body" }
    const document = {
      root: {
        type: "root",
        children: [
          { type: "paragraph", children: [{ type: "text", text: "a" }] },
        ],
      },
    }

    for (const cover of [JSON.stringify(document), "Plain\ntext"]) {
      const stored = {
        id: "trec_1",
        mostra_status: "draft",
        notes: "Simmer",
        cover,
      }

      await expect(
        runStep({ title: "Soup" }, {}, config, false, stored)
      ).resolves.toMatchObject({ output: { errors: [] } })
    }
  })

  it("requires the fields a publish needs for a publish", async () => {
    const stored = { id: "trec_1", mostra_status: "draft", notes: "Simmer" }

    await expect(
      runStep({}, {}, undefined, false, stored, "publish")
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: "title: Required",
    })
  })

  it("saves a draft without the fields only a publish needs", async () => {
    await expect(
      runStep({ title: null, notes: "Simmer" })
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  it("refuses an empty field with the message its schema gives", async () => {
    const config = buildTestConfig()
    config.collections[0].fields!.notes = {
      type: "textarea",
      label: "Notes",
      serverValidation: z.string({ error: "Add the notes" }),
    }

    await expect(runStep({ notes: "" }, {}, config)).rejects.toMatchObject({
      type: "invalid_data",
      message: "notes: Add the notes",
    })
  })

  it("requires the fields a publish needs on a save of a published document", async () => {
    const stored = {
      id: "trec_1",
      mostra_status: "published",
      title: "Soup",
      notes: "Simmer",
    }

    await expect(
      runStep({ title: null }, {}, undefined, false, stored)
    ).rejects.toMatchObject({ message: "title: Required" })
    await expect(
      runStep({ title: null }, {}, undefined, false, {
        ...stored,
        mostra_status: "draft",
      })
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  describe("areas", () => {
    const stored = {
      id: "trec_1",
      mostra_status: "draft",
      notes: "Simmer",
      sections: [
        { id: "tstep_1", mostra_block_type: "step", heading: "Chop" },
        { id: "tcall_1", mostra_block_type: "callout", body: "Hot" },
      ],
    }

    /**
     * Builds a config whose `sections` area allows steps only, so its callouts are stale.
     *
     * @returns The config.
     */
    const buildConfigWithoutCallouts = (): Config => {
      const config = buildTestConfig()
      config.collections[0].areas!.sections.blocks = ["step"]

      return config
    }

    it("passes the blocks of the types the area allows", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [
            { id: "tstep_1", mostra_block_type: "step", heading: "Chop" },
            { mostra_block_type: "callout", body: buildRichText("New") },
          ],
        })
      ).resolves.toMatchObject({ output: { errors: [] } })
    })

    it("refuses a block's field of the wrong type at its path", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [{ mostra_block_type: "step", heading: 3 }],
        })
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: expect.stringContaining("sections.0.heading:"),
      })
    })

    it("refuses a publish a block's rule refuses, at the block's field", async () => {
      const config = buildTestConfig()
      config.blocks![1].serverPublishValidation = z
        .object({ body: z.string().nullable(), image: z.string().nullable() })
        .refine((callout) => !callout.image || callout.body, {
          path: ["body"],
          message: "Describe the image",
        })
      const areas = {
        sections: [{ mostra_block_type: "callout", image: "med_1" }],
      }

      await expect(
        runStep({ title: "Soup" }, {}, config, false, stored, "shape", areas)
      ).resolves.toMatchObject({ output: { errors: [] } })
      await expect(
        runStep({ title: "Soup" }, {}, config, false, stored, "publish", areas)
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "sections.0.body: Describe the image",
      })
    })

    it("keeps a stored block whose type the area no longer allows", async () => {
      await expect(
        runStep(
          {},
          {},
          buildConfigWithoutCallouts(),
          false,
          stored,
          undefined,
          {
            sections: [{ id: "tcall_1", mostra_block_type: "callout" }],
          }
        )
      ).resolves.toMatchObject({ output: { errors: [] } })
    })

    it("refuses a block of a type outside the area whose id is not stored there", async () => {
      await expect(
        runStep(
          {},
          {},
          buildConfigWithoutCallouts(),
          false,
          stored,
          undefined,
          {
            sections: [
              { id: "tstep_1", mostra_block_type: "step", heading: "Chop" },
              { id: "tcall_9", mostra_block_type: "callout" },
            ],
          }
        )
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "sections.1: This block type is not allowed here",
      })
    })

    it("refuses a block id the body sends twice, at the repeat", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [
            { id: "tstep_1", mostra_block_type: "step", heading: "Chop" },
            { id: "tstep_1", mostra_block_type: "step", heading: "Stir" },
          ],
        })
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "sections.1: This block is sent more than once",
      })
    })

    it("refuses a block sent inside its own area", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [
            {
              id: "tstep_1",
              mostra_block_type: "step",
              heading: "Chop",
              tips: [
                { id: "tstep_1", mostra_block_type: "step", heading: "Chop" },
              ],
            },
          ],
        })
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "sections.0.tips.0: This block is sent more than once",
      })
    })

    it("passes new blocks, which carry no id", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [
            { mostra_block_type: "step", heading: "Chop" },
            { mostra_block_type: "step", heading: "Stir" },
          ],
        })
      ).resolves.toMatchObject({ output: { errors: [] } })
    })

    it("reports a repeated block id in report mode", async () => {
      await expect(
        runStep({}, {}, undefined, true, stored, undefined, {
          sections: [
            { id: "tstep_1", mostra_block_type: "step", heading: "Chop" },
            { id: "tstep_1", mostra_block_type: "step", heading: "Stir" },
          ],
        })
      ).resolves.toMatchObject({
        output: {
          errors: [
            {
              path: "sections.1",
              message: "This block is sent more than once",
            },
          ],
        },
      })
    })

    it("keeps a stale step in a step's tips only where it is stored, in the same step's tips", async () => {
      const config = buildTestConfig()
      config.blocks![0].areas!.tips.blocks = ["tip"]
      const nested = {
        id: "trec_1",
        mostra_status: "draft",
        notes: "Simmer",
        sections: [
          {
            id: "tstep_1",
            mostra_block_type: "step",
            tips: [{ id: "tstep_2", mostra_block_type: "step" }],
          },
          { id: "tstep_3", mostra_block_type: "step", tips: [] },
        ],
      }
      const keptStep = { id: "tstep_2", mostra_block_type: "step" }

      await expect(
        runStep({}, {}, config, false, nested, undefined, {
          sections: [
            { id: "tstep_1", mostra_block_type: "step", tips: [keptStep] },
            { id: "tstep_3", mostra_block_type: "step", tips: [] },
          ],
        })
      ).resolves.toMatchObject({ output: { errors: [] } })
      await expect(
        runStep({}, {}, config, false, nested, undefined, {
          sections: [
            { id: "tstep_1", mostra_block_type: "step", tips: [] },
            { id: "tstep_3", mostra_block_type: "step", tips: [keptStep] },
          ],
        })
      ).rejects.toMatchObject({
        message: "sections.1.tips.0: This block type is not allowed here",
      })
    })

    it("refuses an unknown block type sent as an id and a type", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [{ id: "tstep_1", mostra_block_type: "video" }],
        })
      ).rejects.toMatchObject({
        message: "sections.0: This block type is not allowed here",
      })
    })

    it("checks the areas a document holds itself, as a publish of a snapshot sends them", async () => {
      await expect(
        runStep(
          { sections: [{ id: "tcall_9", mostra_block_type: "callout" }] },
          {},
          buildConfigWithoutCallouts(),
          false,
          stored,
          "shape"
        )
      ).rejects.toMatchObject({
        message: "sections.0: This block type is not allowed here",
      })
    })
  })
})

describe("validateCmsDocumentStep, on media", () => {
  /**
   * Runs the step on the recipe collection with the media records a read found.
   *
   * @param input - The values, the areas and what else the step takes.
   * @returns What the step resolves to.
   */
  const runMediaStep = (
    input: Pick<ValidateCmsDocumentInput, "document" | "areas" | "report">
  ) => {
    const registry = prepareRegistry(buildTestConfig())
    const container = {
      resolve: jest.fn((registrationName: string) => {
        if (registrationName === CMS_MODULE) {
          return { getConfig: () => buildTestConfig() }
        }
        throw new Error(`Unexpected dependency: ${registrationName}`)
      }),
    }
    const invoke = validateCmsDocumentStep as unknown as (
      stepInput: ValidateCmsDocumentInput,
      context: { container: typeof container }
    ) => Promise<{ output: { errors: unknown[] } }>

    return invoke(
      {
        collection: "recipe",
        taken: {},
        ...input,
        media: {
          placement: buildReadPlacement(registry, registry.collections.recipe),
          records: {
            id: [{ id: "cover.jpg", url: "http://localhost/static/cover.jpg" }],
            url: [],
          },
        },
      },
      { container }
    )
  }

  it("passes a media value the provider found", async () => {
    await expect(
      runMediaStep({ document: { notes: "Simmer", cover: "cover.jpg" } })
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  it("refuses a media value the provider did not find, at its path", async () => {
    await expect(
      runMediaStep({
        document: { notes: "Simmer", cover: "lost.jpg" },
        areas: {
          sections: [{ mostra_block_type: "callout", image: "gone.jpg" }],
        },
      })
    ).rejects.toMatchObject({
      type: "invalid_data",
      message:
        'cover: The file "lost.jpg" was not found\nsections.0.image: The file "gone.jpg" was not found',
    })
  })

  it("reports a media value the provider did not find in report mode", async () => {
    const { output } = await runMediaStep({
      document: { notes: "Simmer", gallery: ["cover.jpg", "lost.png"] },
      report: true,
    })

    expect(output.errors).toEqual([
      { path: "gallery", message: 'The file "lost.png" was not found' },
    ])
  })
})

describe("validateCmsDocumentStep, on relationships", () => {
  /**
   * Runs the step on the settings, whose required note is stored, with the live documents a read found.
   *
   * @param input - The values, what the read found, and whether to report.
   * @returns What the step resolves to.
   */
  const runRelationStep = (
    input: Pick<ValidateCmsDocumentInput, "document" | "related" | "report">
  ) => {
    const container = {
      resolve: jest.fn((registrationName: string) => {
        if (registrationName === CMS_MODULE) {
          return { getConfig: () => buildTestConfig() }
        }
        throw new Error(`Unexpected dependency: ${registrationName}`)
      }),
    }
    const invoke = validateCmsDocumentStep as unknown as (
      stepInput: ValidateCmsDocumentInput,
      context: { container: typeof container }
    ) => Promise<{ output: { errors: unknown[] } }>

    return invoke(
      {
        collection: "settings",
        taken: {},
        submitted: Object.keys(input.document),
        stored: { id: "tset_1", featured_note: "Free delivery" },
        ...input,
      },
      { container }
    )
  }

  it("passes a relationship naming a live document", async () => {
    await expect(
      runRelationStep({
        document: { featured_recipe_id: "trec_1" },
        related: { featured_recipe_id: ["trec_1"] },
      })
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  it("refuses a relationship naming no live document, at its path", async () => {
    await expect(
      runRelationStep({
        document: { featured_recipe_id: "trec_gone" },
        related: { featured_recipe_id: [] },
      })
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: 'featured_recipe_id: The document "trec_gone" was not found',
    })
  })

  it("reports a relationship naming no live document in report mode", async () => {
    const { output } = await runRelationStep({
      document: { featured_recipe_id: "trec_gone" },
      related: { featured_recipe_id: [] },
      report: true,
    })

    expect(output.errors).toEqual([
      {
        path: "featured_recipe_id",
        message: 'The document "trec_gone" was not found',
      },
    ])
  })
})

describe("validateCmsDocumentStep, on validation scopes", () => {
  /** What a test sets of the step's input. `submitted` is the names of the document and the areas. */
  type ScopeInput = Pick<ValidateCmsDocumentInput, "document"> &
    Partial<ValidateCmsDocumentInput>

  /**
   * Runs the step as a save does, with the names the body holds.
   *
   * @param collection - The collection's slug.
   * @param config - The CMS config, its registry built for this run.
   * @param input - The values and what else the step takes.
   * @returns The errors, as one line each.
   */
  const listSaveErrors = async (
    collection: string,
    config: Config,
    input: ScopeInput
  ): Promise<string[]> => {
    const container = {
      resolve: jest.fn((registrationName: string) => {
        if (registrationName === CMS_MODULE) {
          return { getConfig: () => config }
        }
        throw new Error(`Unexpected dependency: ${registrationName}`)
      }),
    }
    let step = validateCmsDocumentStep

    jest.isolateModules(() => {
      step = require("../validate-cms-document").validateCmsDocumentStep
    })

    const invoke = step as unknown as (
      stepInput: ValidateCmsDocumentInput,
      context: { container: typeof container }
    ) => Promise<{ output: { errors: DocumentError[] } }>
    const { output } = await invoke(
      {
        collection,
        taken: {},
        submitted: Object.keys({ ...input.document, ...input.areas }),
        report: true,
        ...input,
      },
      { container }
    )

    return output.errors.map(({ path, message }) => `${path}: ${message}`)
  }

  /**
   * Builds the test config with the recipe a singleton without drafts. Its sections are a title beside a tab
   * of its required status, its media, its blocks, and the rest of its fields.
   *
   * @param change - Changes the recipe's config in place.
   * @returns The config.
   */
  const buildRecipeConfig = (
    change: (
      recipe: CollectionConfig,
      delivery: LayoutTabConfig
    ) => void = () => undefined
  ): Config => {
    const config = buildTestConfig()
    const recipe = config.collections[0]
    const delivery: LayoutTabConfig = {
      label: "Delivery",
      validationScope: true,
      fields: ["servings", "status"],
    }

    recipe.singleton = true
    recipe.drafts = false
    Object.assign(recipe.fields!.status, { serverValidation: z.string() })
    recipe.admin = {
      edit: "page",
      sections: [
        {
          key: "product",
          label: "Product",
          fields: [
            {
              type: "tabs",
              tabs: [{ label: "Basics", fields: ["title"] }, delivery],
            },
          ],
        },
        { key: "media", label: "Media", fields: ["cover", "gallery"] },
        {
          key: "content",
          label: "Content",
          fields: ["difficulty"],
          areas: ["sections"],
        },
        {
          key: "rest",
          label: "Rest",
          fields: [
            "slug",
            "vegan",
            "cooked_at",
            "notes",
            "labels",
            "summary",
            "related_recipe_id",
          ],
        },
      ],
    }
    change(recipe, delivery)

    return config
  }

  /**
   * Builds the test config with the settings changed.
   *
   * @param change - Changes the settings' config in place.
   * @returns The config.
   */
  const buildSettingsConfig = (
    change: (settings: CollectionConfig) => void
  ): Config => {
    const config = buildTestConfig()
    change(config.collections.find(({ slug }) => slug === "settings")!)

    return config
  }

  /**
   * Builds a rule over the settings' title, note and recipe that never passes.
   *
   * @param path - The path of its issue.
   * @returns The rule.
   */
  const buildFailingRule = (path: string[]) =>
    z
      .object({
        title: z.string().nullable(),
        featured_note: z.string().nullable(),
        featured_recipe_id: z.string().nullable(),
      })
      .refine(() => false, { path, message: "Broken rule" })

  /** A saved recipe with every required field filled. */
  const stored = {
    id: "trec_1",
    mostra_status: "published",
    title: "Soup",
    notes: "Simmer",
    status: "tested",
  }

  /** The same recipe without its required status. */
  const incomplete = { ...stored, status: null }

  it("saves a section while a tab that is a scope of its own misses its required field", async () => {
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { title: "Pie" },
        stored: incomplete,
      })
    ).toEqual([])
  })

  it("refuses the same save when the tab is part of its section's scope", async () => {
    const config = buildRecipeConfig((_recipe, delivery) => {
      delete delivery.validationScope
    })

    expect(
      await listSaveErrors("recipe", config, {
        document: { title: "Pie" },
        stored: incomplete,
      })
    ).toEqual(["status: Required"])
  })

  it("refuses an optional field of a scope whose required field is empty", async () => {
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { title: "Pie", servings: 4 },
        stored: incomplete,
      })
    ).toEqual(["status: Required"])
  })

  it("takes a required field of the scope the body leaves out from the stored document", async () => {
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { servings: 4 },
        stored,
      })
    ).toEqual([])
  })

  it("takes a tab that is a scope of its own once the save leaves all of it empty", async () => {
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { servings: null, status: null },
        stored: { ...stored, servings: 4 },
      })
    ).toEqual([])
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { status: null },
        stored,
      })
    ).toEqual([])
  })

  it("takes a tab that is a scope of its own while its other field keeps its default", async () => {
    const config = buildRecipeConfig((recipe, delivery) => {
      delivery.fields = ["difficulty", "status"]
      Object.assign(recipe.admin!.sections![2], { fields: ["servings"] })
    })

    expect(
      await listSaveErrors("recipe", config, {
        document: { difficulty: "easy", status: null },
        stored: { ...stored, difficulty: "hard" },
      })
    ).toEqual([])
    expect(
      await listSaveErrors("recipe", config, {
        document: { difficulty: "hard", status: null },
        stored: { ...stored, difficulty: "easy" },
      })
    ).toEqual(["status: Required"])
  })

  it("takes a tab that is a scope of its own left empty but for the slug the server filled", async () => {
    const config = buildRecipeConfig((recipe, delivery) => {
      const rest = recipe.admin!.sections![3]
      delivery.fields = ["slug", "status"]
      rest.fields = [
        "servings",
        ...rest.fields.filter((name) => name !== "slug"),
      ]
    })

    expect(
      await listSaveErrors("recipe", config, {
        document: { slug: "soup", status: null },
        stored: { ...stored, slug: "soup" },
        submitted: ["slug", "status"],
        filled_slugs: ["slug"],
      })
    ).toEqual([])
  })

  it("checks a changed slug without the fields of its section", async () => {
    const config = buildRecipeConfig()
    const incompleteRest = { ...stored, notes: null }

    expect(
      await listSaveErrors("recipe", config, {
        document: { slug: "pie" },
        stored: incompleteRest,
      })
    ).toEqual([])
    expect(
      await listSaveErrors("recipe", config, {
        document: { slug: "Not a slug" },
        stored: incompleteRest,
      })
    ).toEqual(["slug: Use lowercase letters, digits and hyphens"])
  })

  it("refuses a required field emptied while a stored one of its tab stays filled", async () => {
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { status: null },
        stored: { ...stored, servings: 4 },
      })
    ).toEqual(["status: Required"])
  })

  it("refuses a section left empty, as only a part with the key may be", async () => {
    const config = buildRecipeConfig((recipe) => {
      Object.assign(recipe.fields!.cover, { serverValidation: z.string() })
    })

    expect(
      await listSaveErrors("recipe", config, {
        document: { cover: null, gallery: null },
        stored: { ...stored, cover: "cover.png" },
      })
    ).toEqual(["cover: Required"])
  })

  it("needs an empty tab that is a scope of its own for a publish", async () => {
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: {},
        stored: incomplete,
        submitted: undefined,
      })
    ).toEqual(["status: Required"])
  })

  it("checks no field of a scope the body does not touch, its type included", async () => {
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { title: "Pie" },
        stored: { ...stored, status: "removed" },
      })
    ).toEqual([])
    expect(
      await listSaveErrors("recipe", buildRecipeConfig(), {
        document: { servings: 4 },
        stored: { ...stored, status: "removed" },
      })
    ).toEqual([expect.stringContaining("status: ")])
  })

  it.each([
    ["a field", { title: "Soup" }],
    ["nothing", {}],
  ])(
    "checks the whole document at a save of %s with the document as one scope",
    async (_name, document) => {
      const config = buildRecipeConfig((recipe, delivery) => {
        recipe.validationScope = "document"
        delete delivery.validationScope
      })

      expect(
        await listSaveErrors("recipe", config, {
          document,
          stored: incomplete,
        })
      ).toEqual(["status: Required"])
    }
  )

  it("creates a singleton from an empty body, unless a column the model requires is missing", async () => {
    expect(
      await listSaveErrors("settings", buildTestConfig(), { document: {} })
    ).toEqual([])
    expect(
      await listSaveErrors("faq", buildTestConfig(), { document: {} })
    ).toEqual(["title: Required"])
  })

  it("requires a column the model requires at a create, whatever scope the body touches", async () => {
    const config = buildTestConfig()
    config.collections.find(({ slug }) => slug === "faq")!.admin.sections = [
      { key: "title", label: "Title", fields: ["title"] },
      { key: "faq", label: "FAQ", fields: [], areas: ["questions"] },
    ]

    expect(
      await listSaveErrors("faq", config, {
        document: {},
        areas: { questions: [] },
      })
    ).toEqual(["title: Required"])
  })

  it("saves one field of a list's document while another scope misses a required field", async () => {
    expect(
      await listSaveErrors("tag", buildTestConfig(), {
        document: { name: "Mild" },
        stored: { id: "ttag_1", name: "Spicy", mostra_status: "published" },
      })
    ).toEqual([])
  })

  it("checks a new document of a list whole, whatever the body names", async () => {
    expect(
      await listSaveErrors("tag", buildTestConfig(), {
        document: { name: "Mild" },
      })
    ).toEqual(["description: Required"])
  })

  it("checks a slug the server filled by its own field, without the rest of its scope", async () => {
    const config = buildRecipeConfig((recipe) => {
      recipe.fields!.vegan = {
        type: "boolean",
        label: "Vegan",
        serverValidation: z.boolean(),
      }
    })
    const submitted = ["title"]
    const filled_slugs = ["slug"]

    expect(
      await listSaveErrors("recipe", config, {
        document: { title: "Soup", slug: "soup" },
        submitted,
        filled_slugs,
        stored,
      })
    ).toEqual([])
    expect(
      await listSaveErrors("recipe", config, {
        document: { title: "Soup", slug: "Not a slug" },
        submitted,
        filled_slugs,
        stored,
      })
    ).toEqual(["slug: Use lowercase letters, digits and hyphens"])
  })

  it("checks no value the server added outside the scopes of a singleton's first save", async () => {
    const config = buildRecipeConfig((recipe) => {
      recipe.fields!.notes = {
        type: "textarea",
        label: "Notes",
        defaultValue: "Simmer",
      }
    })
    const document = {
      title: "Soup",
      notes: "Simmer",
      difficulty: "easy",
      status: null,
      vegan: false,
    }

    expect(
      await listSaveErrors("recipe", config, {
        document,
        submitted: ["title"],
      })
    ).toEqual([])
    expect(
      await listSaveErrors("recipe", config, {
        document,
        submitted: ["title", "status", "servings"],
      })
    ).toEqual([])
    expect(
      await listSaveErrors("recipe", config, {
        document: { ...document, servings: 2 },
        submitted: ["servings"],
      })
    ).toEqual(["status: Required"])
  })

  it("reads the default of a section that is not sent in a rule over two sections", async () => {
    const config = buildSettingsConfig((settings) => {
      settings.serverValidation = z
        .object({ title: z.string().nullable() })
        .refine(({ title }) => title !== "Our shop", {
          path: ["featured_note"],
          message: "Name the shop first",
        })
    })

    expect(
      await listSaveErrors("settings", config, {
        document: {
          title: "Our shop",
          featured_note: "Free delivery",
          featured_recipe_id: null,
        },
        submitted: ["featured_note"],
      })
    ).toEqual(["featured_note: Name the shop first"])
  })

  describe("the blocks of an area the body leaves out", () => {
    const sections = [{ id: "tstep_1", mostra_block_type: "step" }]

    /**
     * Sets how many blocks the recipe's area takes.
     *
     * @param recipe - The recipe's config.
     */
    const limitArea = (recipe: CollectionConfig) => {
      Object.assign(recipe.areas!.sections, { minRows: 1, maxRows: 2 })
    }

    it("refuses too few or too many of them in a touched scope of a singleton", async () => {
      const config = buildRecipeConfig(limitArea)
      const document = { difficulty: "easy" }

      expect(
        await listSaveErrors("recipe", config, {
          document: { ...document, notes: "Simmer" },
          submitted: ["difficulty"],
        })
      ).toEqual(["sections: Add at least 1 block"])
      expect(
        await listSaveErrors("recipe", config, {
          document,
          stored: { ...stored, sections: [] },
        })
      ).toEqual(["sections: Add at least 1 block"])
      expect(
        await listSaveErrors("recipe", config, {
          document,
          stored: {
            ...stored,
            sections: [...sections, ...sections, ...sections],
          },
        })
      ).toEqual(["sections: Keep at most 2 blocks"])
    })

    it("takes the stored number when it fits, without checking the blocks again", async () => {
      expect(
        await listSaveErrors("recipe", buildRecipeConfig(limitArea), {
          document: { difficulty: "easy" },
          stored: { ...stored, sections },
        })
      ).toEqual([])
    })

    it("leaves them to the save of their own scope", async () => {
      expect(
        await listSaveErrors("recipe", buildRecipeConfig(limitArea), {
          document: { title: "Pie" },
          stored: { ...stored, sections: [] },
        })
      ).toEqual([])
    })

    it("does not count them in a list, whose create form shows no areas", async () => {
      const config = buildRecipeConfig((recipe) => {
        limitArea(recipe)
        delete recipe.singleton
      })

      expect(
        await listSaveErrors("recipe", config, {
          document: { difficulty: "easy" },
          stored: { ...stored, sections: [] },
        })
      ).toEqual([])
    })
  })

  describe("the rules over several fields", () => {
    it("refuses a save by a rule inside its scope while another scope is incomplete", async () => {
      const config = buildSettingsConfig((settings) => {
        settings.admin.sections = [
          {
            key: "main",
            label: "Settings",
            fields: ["title", "featured_recipe_id"],
          },
          { key: "note", label: "Note", fields: ["featured_note"] },
        ]
        settings.serverValidation = z
          .object({
            title: z.string().nullable(),
            featured_recipe_id: z.string().nullable(),
          })
          .refine(
            ({ title, featured_recipe_id }) => !featured_recipe_id || title,
            { path: ["title"], message: "Name the recipe" }
          )
      })

      expect(
        await listSaveErrors("settings", config, {
          document: { featured_recipe_id: "trec_1" },
        })
      ).toEqual(["title: Name the recipe"])
    })

    it("reads the stored fields of another scope, and refuses at a field of the touched one", async () => {
      const config = buildTestConfig()
      const document = { title: "Featured" }

      expect(await listSaveErrors("settings", config, { document })).toEqual([
        "title: Write the featured note first",
      ])
      expect(
        await listSaveErrors("settings", config, {
          document,
          stored: { id: "tset_1", featured_note: "Free delivery" },
        })
      ).toEqual([])
    })

    it("leaves an error at a field of another scope to that scope's save", async () => {
      const config = buildSettingsConfig((settings) => {
        settings.serverValidation = buildFailingRule(["featured_note"])
      })

      expect(
        await listSaveErrors("settings", config, {
          document: { title: "Main" },
        })
      ).toEqual([])
      expect(
        await listSaveErrors("settings", config, {
          document: { featured_note: "Free delivery" },
          stored: { id: "tset_1", title: "Main" },
        })
      ).toEqual(["featured_note: Broken rule"])
    })

    it("refuses at a field of another scope in a list", async () => {
      const config = buildSettingsConfig((settings) => {
        delete settings.singleton
        settings.serverValidation = buildFailingRule(["featured_note"])
      })

      expect(
        await listSaveErrors("settings", config, {
          document: { title: "Main" },
          stored: { id: "tset_1" },
        })
      ).toEqual(["featured_note: Broken rule"])
    })

    it("refuses every save by a rule that names no field", async () => {
      const config = buildSettingsConfig((settings) => {
        settings.serverValidation = buildFailingRule([])
      })

      expect(
        await listSaveErrors("settings", config, {
          document: { title: "Main" },
        })
      ).toEqual([": Broken rule"])
    })

    describe("over a stored value of another scope", () => {
      /**
       * Lists the errors of a save of the title over a stored status, by a rule whose one issue says what
       * status it got.
       *
       * @param status - The rule's schema of the status.
       * @param value - The stored status.
       * @param change - Changes the recipe's config in place.
       * @returns The errors, as one line each.
       */
      const listTitleErrors = (
        status: z.ZodType,
        value: string,
        change: (recipe: CollectionConfig) => void = () => undefined
      ) =>
        listSaveErrors(
          "recipe",
          buildRecipeConfig((recipe) => {
            recipe.serverValidation = z
              .object({ title: z.string().nullable(), status })
              .superRefine((values, context) =>
                context.addIssue({
                  code: "custom",
                  path: ["title"],
                  message: `Got ${values.status}`,
                })
              )
            change(recipe)
          }),
          { document: { title: "Pie" }, stored: { ...stored, status: value } }
        )

      it("gives the rule null for an option the config has dropped", async () => {
        const choice = z.enum(["tested", "draft"]).nullable()

        expect(await listTitleErrors(choice, "draft")).toEqual([
          "title: Got draft",
        ])
        expect(await listTitleErrors(choice, "removed")).toEqual([
          "title: Got null",
        ])
      })

      it("gives null for a text that fits its field and not the rule", async () => {
        expect(
          await listTitleErrors(
            z.enum(["tested", "draft"]).nullable(),
            "removed",
            (recipe) => {
              recipe.fields!.status = {
                type: "text",
                label: "Status",
                serverValidation: z.string(),
              }
            }
          )
        ).toEqual(["title: Got null"])
      })

      it("keeps a value the rule can read, though it no longer fits its field", async () => {
        expect(await listTitleErrors(z.string().nullable(), "removed")).toEqual(
          ["title: Got removed"]
        )
      })
    })

    it("runs the rule of a publish when the error of the first rule waits for another scope", async () => {
      const config = buildSettingsConfig((settings) => {
        settings.serverValidation = buildFailingRule(["featured_note"])
        settings.serverPublishValidation = buildFailingRule(["title"])
      })

      expect(
        await listSaveErrors("settings", config, {
          document: { title: "Main" },
        })
      ).toEqual(["title: Broken rule"])
    })
  })
})
