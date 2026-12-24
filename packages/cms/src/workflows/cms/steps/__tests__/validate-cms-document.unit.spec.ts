import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { buildReadPlacement } from "../../../../lib/document/read-document/build-read-placement"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type ValidateCmsDocumentInput,
  validateCmsDocumentStep,
} from "../validate-cms-document"
import type { CollectionConfig } from "../../../../lib/config/admin-shared/types/collection"
import type { Config } from "../../../../lib/config/types/config"
import type { LayoutTabConfig } from "../../../../lib/config/admin-shared/types/layout"
import type { DocumentError } from "../../../../lib/document/admin-shared/types/document-errors"
import type { TakenValues } from "../../types/taken-values"
import { prepareSaveMode } from "../../utils/prepare-save-mode"
import { DocumentSchemaMode } from "../../../../lib/document/admin-shared/constants/document-schema-mode"
import { EditMode } from "../../../../lib/config/admin-shared/constants/edit-mode"
import { FieldType } from "../../../../lib/config/admin-shared/constants/field-type"
import { LayoutNodeType } from "../../../../shared/layout/constants/layout-node-type"
import { ValidationScopeMode } from "../../../../lib/config/admin-shared/constants/validation-scope-mode"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds a rich text document of one paragraph, as the body of an image with text holds it.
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
 * Runs the step with a container holding the CMS module.
 *
 * @param input - The step's input.
 * @param config - The CMS config, or the test config when left out.
 * @returns What the step resolves to.
 */
const invokeStep = async (
  input: ValidateCmsDocumentInput,
  config?: Config
): Promise<{ output: { errors: DocumentError[] } }> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(config ?? buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = validateCmsDocumentStep as unknown as (
    stepInput: ValidateCmsDocumentInput,
    context: { container: typeof container }
  ) => Promise<{ output: { errors: DocumentError[] } }>

  return invoke(input, { container })
}

/**
 * Runs the step on the post collection.
 *
 * @param document - The values to check.
 * @param taken - The unique values live posts hold.
 * @param config - The CMS config, or the test config when left out.
 * @param report - Whether the step returns the problems instead of throwing.
 * @param stored - The stored document, for an edit.
 * @param mode - The schema's mode; `shape` by default.
 * @param areas - The areas the body holds.
 * @param collection - The collection's slug; the posts by default.
 * @returns What the step resolves to.
 */
const runStep = async (
  document: Record<string, unknown>,
  taken: TakenValues = {},
  config?: Config,
  report?: boolean,
  stored?: Record<string, unknown>,
  mode: DocumentSchemaMode = DocumentSchemaMode.SHAPE,
  areas?: ValidateCmsDocumentInput["areas"],
  collection = "post"
) =>
  invokeStep(
    {
      collection,
      document,
      taken_values: taken,
      report,
      stored,
      mode,
      areas,
    },
    config
  )

describe("validateCmsDocumentStep", () => {
  it("checks a new document of a collection without drafts as a publish", async () => {
    await expect(
      runStep(
        { name: "Spicy" },
        {},
        undefined,
        undefined,
        undefined,
        DocumentSchemaMode.PUBLISH,
        undefined,
        "post_tag"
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
        { id: "tptag_1", name: "Spicy", mostra_status: "draft" },
        DocumentSchemaMode.PUBLISH,
        undefined,
        "post_tag"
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
      runStep({
        notes: "Simmer",
        reading_time: "four",
        mostra_status: "published",
      })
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
      type: FieldType.SLUG,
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
        id: "tpost_1",
        mostra_status: "draft",
        slug: "soup",
        notes: "Simmer",
      })
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  it("checks an edit over the stored values", async () => {
    const stored = {
      id: "tpost_1",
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
    config.collections[0].fields!.cover = {
      type: FieldType.RICHTEXT,
      label: "Body",
    }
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
        id: "tpost_1",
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
    const stored = { id: "tpost_1", mostra_status: "draft", notes: "Simmer" }

    await expect(
      runStep({}, {}, undefined, false, stored, DocumentSchemaMode.PUBLISH)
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
      type: FieldType.TEXTAREA,
      label: "Notes",
      serverValidation: z.string({ error: "Add the notes" }),
    }

    await expect(runStep({ notes: "" }, {}, config)).rejects.toMatchObject({
      type: "invalid_data",
      message: "notes: Add the notes",
    })
  })

  it("requires the fields a publish needs in publish mode, and not in shape mode", async () => {
    const stored = {
      id: "tpost_1",
      mostra_status: "published",
      title: "Soup",
      notes: "Simmer",
    }

    await expect(
      runStep(
        { title: null },
        {},
        undefined,
        false,
        stored,
        DocumentSchemaMode.PUBLISH
      )
    ).rejects.toMatchObject({ message: "title: Required" })
    await expect(
      runStep(
        { title: null },
        {},
        undefined,
        false,
        stored,
        DocumentSchemaMode.SHAPE
      )
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  describe("areas", () => {
    const stored = {
      id: "tpost_1",
      mostra_status: "draft",
      notes: "Simmer",
      sections: [
        { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
        { id: "timgtx_1", mostra_block_type: "image_text", body: "Hot" },
      ],
    }

    /**
     * Builds a config whose `sections` area allows card grids only, so its images with text are stale.
     *
     * @returns The config.
     */
    const buildConfigWithoutImageTexts = (): Config => {
      const config = buildTestConfig()
      config.collections[0].areas!.sections.blocks = ["card_grid"]

      return config
    }

    it("passes the blocks of the types the area allows", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
            { mostra_block_type: "image_text", body: buildRichText("New") },
          ],
        })
      ).resolves.toMatchObject({ output: { errors: [] } })
    })

    it("refuses a block's field of the wrong type at its path", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [{ mostra_block_type: "card_grid", title: 3 }],
        })
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: expect.stringContaining("sections.0.title:"),
      })
    })

    it("refuses a publish a block's rule refuses, at the block's field", async () => {
      const config = buildTestConfig()
      config.blocks![1].serverPublishValidation = z
        .object({ body: z.string().nullable(), image: z.string().nullable() })
        .refine((imageText) => !imageText.image || imageText.body, {
          path: ["body"],
          message: "Describe the image",
        })
      const areas = {
        sections: [{ mostra_block_type: "image_text", image: "med_1" }],
      }

      await expect(
        runStep(
          { title: "Soup" },
          {},
          config,
          false,
          stored,
          DocumentSchemaMode.SHAPE,
          areas
        )
      ).resolves.toMatchObject({ output: { errors: [] } })
      await expect(
        runStep(
          { title: "Soup" },
          {},
          config,
          false,
          stored,
          DocumentSchemaMode.PUBLISH,
          areas
        )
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
          buildConfigWithoutImageTexts(),
          false,
          stored,
          undefined,
          {
            sections: [{ id: "timgtx_1", mostra_block_type: "image_text" }],
          }
        )
      ).resolves.toMatchObject({ output: { errors: [] } })
    })

    it("refuses a block of a type outside the area whose id is not stored there", async () => {
      await expect(
        runStep(
          {},
          {},
          buildConfigWithoutImageTexts(),
          false,
          stored,
          undefined,
          {
            sections: [
              { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
              { id: "timgtx_9", mostra_block_type: "image_text" },
            ],
          }
        )
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "sections.1: This block type is not allowed here",
      })
    })

    it("refuses a stored block moved into a new block's area of the document area's name", async () => {
      const config = buildTestConfig()
      const cardGrid = config.blocks!.find(({ slug }) => slug === "card_grid")!

      // The card grid's area takes the name of the document's, and allows no image with text.
      cardGrid.areas = { sections: cardGrid.areas!.items }

      await expect(
        runStep({}, {}, config, false, stored, DocumentSchemaMode.SHAPE, {
          sections: [
            {
              mostra_block_type: "card_grid",
              title: "New",
              sections: [{ id: "timgtx_1", mostra_block_type: "image_text" }],
            },
          ],
        })
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "sections.0.sections.0: This block type is not allowed here",
      })
    })

    it("refuses a block id the body sends twice, at the repeat", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Stir" },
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
              id: "tcgrid_1",
              mostra_block_type: "card_grid",
              title: "Chop",
              items: [
                {
                  id: "tcgrid_1",
                  mostra_block_type: "card_grid",
                  title: "Chop",
                },
              ],
            },
          ],
        })
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "sections.0.items.0: This block is sent more than once",
      })
    })

    it("passes new blocks, which carry no id", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [
            { mostra_block_type: "card_grid", title: "Chop" },
            { mostra_block_type: "card_grid", title: "Stir" },
          ],
        })
      ).resolves.toMatchObject({ output: { errors: [] } })
    })

    it("reports a repeated block id in report mode", async () => {
      await expect(
        runStep({}, {}, undefined, true, stored, undefined, {
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Stir" },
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

    it("keeps a stale card grid in a card grid's items only where it is stored, in the same card grid's items", async () => {
      const config = buildTestConfig()
      config.blocks![0].areas!.items.blocks = ["card"]
      const nested = {
        id: "tpost_1",
        mostra_status: "draft",
        notes: "Simmer",
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            items: [{ id: "tcgrid_2", mostra_block_type: "card_grid" }],
          },
          { id: "tcgrid_3", mostra_block_type: "card_grid", items: [] },
        ],
      }
      const keptCardGrid = { id: "tcgrid_2", mostra_block_type: "card_grid" }

      await expect(
        runStep({}, {}, config, false, nested, undefined, {
          sections: [
            {
              id: "tcgrid_1",
              mostra_block_type: "card_grid",
              items: [keptCardGrid],
            },
            { id: "tcgrid_3", mostra_block_type: "card_grid", items: [] },
          ],
        })
      ).resolves.toMatchObject({ output: { errors: [] } })
      await expect(
        runStep({}, {}, config, false, nested, undefined, {
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid", items: [] },
            {
              id: "tcgrid_3",
              mostra_block_type: "card_grid",
              items: [keptCardGrid],
            },
          ],
        })
      ).rejects.toMatchObject({
        message: "sections.1.items.0: This block type is not allowed here",
      })
    })

    it("refuses an unknown block type sent as an id and a type", async () => {
      await expect(
        runStep({}, {}, undefined, false, stored, undefined, {
          sections: [{ id: "tcgrid_1", mostra_block_type: "video" }],
        })
      ).rejects.toMatchObject({
        message: "sections.0: This block type is not allowed here",
      })
    })

    it("checks the areas a document holds itself, as a publish of a snapshot sends them", async () => {
      await expect(
        runStep(
          { sections: [{ id: "timgtx_9", mostra_block_type: "image_text" }] },
          {},
          buildConfigWithoutImageTexts(),
          false,
          stored,
          DocumentSchemaMode.SHAPE
        )
      ).rejects.toMatchObject({
        message: "sections.0: This block type is not allowed here",
      })
    })
  })
})

describe("validateCmsDocumentStep, on media", () => {
  /**
   * Runs the step on the post collection with the media records a read found.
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
          return buildTestCmsModule(buildTestConfig())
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
        collection: "post",
        taken_values: {},
        mode: DocumentSchemaMode.SHAPE,
        ...input,
        media_read: {
          placement: buildReadPlacement(registry, registry.collections.post),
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
          sections: [{ mostra_block_type: "image_text", image: "gone.jpg" }],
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
   * Runs the step on the site settings, whose required announcement is stored, with the live documents a read found.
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
          return buildTestCmsModule(buildTestConfig())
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
        collection: "site_settings",
        taken_values: {},
        mode: DocumentSchemaMode.PUBLISH,
        submitted_fields: Object.keys(input.document),
        stored: { id: "tsset_1", announcement: "Free delivery" },
        ...input,
      },
      { container }
    )
  }

  it("passes a relationship naming a live document", async () => {
    await expect(
      runRelationStep({
        document: { featured_post_id: "tpost_1" },
        related: { featured_post_id: ["tpost_1"] },
      })
    ).resolves.toMatchObject({ output: { errors: [] } })
  })

  it("refuses a relationship naming no live document, at its path", async () => {
    await expect(
      runRelationStep({
        document: { featured_post_id: "tpost_gone" },
        related: { featured_post_id: [] },
      })
    ).rejects.toMatchObject({
      type: "invalid_data",
      message: 'featured_post_id: The document "tpost_gone" was not found',
    })
  })

  it("reports a relationship naming no live document in report mode", async () => {
    const { output } = await runRelationStep({
      document: { featured_post_id: "tpost_gone" },
      related: { featured_post_id: [] },
      report: true,
    })

    expect(output.errors).toEqual([
      {
        path: "featured_post_id",
        message: 'The document "tpost_gone" was not found',
      },
    ])
  })
})

describe("validateCmsDocumentStep, on validation scopes", () => {
  /** What a test sets of the step's input. `submitted` is the names of the document and the areas. */
  type ScopeInput = Pick<ValidateCmsDocumentInput, "document"> &
    Partial<ValidateCmsDocumentInput>

  /**
   * Runs the step as a save does, with the names the body holds and the mode of a save in the collection.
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
    const { drafts } = prepareRegistry(config).collections[collection]
    const { output } = await invokeStep(
      {
        collection,
        taken_values: {},
        submitted_fields: Object.keys({ ...input.document, ...input.areas }),
        report: true,
        mode: prepareSaveMode(drafts),
        ...input,
      },
      config
    )

    return output.errors.map(({ path, message }) => `${path}: ${message}`)
  }

  /**
   * Builds the test config with the post a singleton without drafts. Its sections are a title beside a tab
   * of its required status, its media, its blocks, and the rest of its fields.
   *
   * @param change - Changes the post's config in place.
   * @returns The config.
   */
  const buildPostConfig = (
    change: (post: CollectionConfig, delivery: LayoutTabConfig) => void = () =>
      undefined
  ): Config => {
    const config = buildTestConfig()
    const post = config.collections[0]
    const delivery: LayoutTabConfig = {
      label: "Delivery",
      validationScope: true,
      fields: ["reading_time", "status"],
    }

    post.singleton = true
    post.drafts = false
    Object.assign(post.fields!.status, { serverValidation: z.string() })
    post.admin = {
      edit: EditMode.PAGE,
      sections: [
        {
          key: "product",
          label: "Product",
          fields: [
            {
              type: LayoutNodeType.TABS,
              tabs: [{ label: "Basics", fields: ["title"] }, delivery],
            },
          ],
        },
        { key: "media", label: "Media", fields: ["cover", "gallery"] },
        {
          key: "content",
          label: "Content",
          fields: ["layout"],
          areas: ["sections"],
        },
        {
          key: "rest",
          label: "Rest",
          fields: [
            "slug",
            "featured",
            "published_on",
            "notes",
            "keywords",
            "body",
            "related_post_id",
            "tag_ids",
            "author_id",
            "excerpt",
            "product_ids",
          ],
        },
      ],
    }
    change(post, delivery)

    return config
  }

  /**
   * Builds the test config with the site settings changed.
   *
   * @param change - Changes the site settings' config in place.
   * @returns The config.
   */
  const buildSiteSettingsConfig = (
    change: (siteSettings: CollectionConfig) => void
  ): Config => {
    const config = buildTestConfig()
    change(config.collections.find(({ slug }) => slug === "site_settings")!)

    return config
  }

  /**
   * Builds a rule over the site settings' title, announcement and post that never passes.
   *
   * @param path - The path of its issue.
   * @returns The rule.
   */
  const buildFailingRule = (path: string[]) =>
    z
      .object({
        title: z.string().nullable(),
        announcement: z.string().nullable(),
        featured_post_id: z.string().nullable(),
      })
      .refine(() => false, { path, message: "Broken rule" })

  /** A saved post with every required field filled. */
  const stored = {
    id: "tpost_1",
    mostra_status: "published",
    title: "Soup",
    notes: "Simmer",
    status: "reviewed",
  }

  /** The same post without its required status. */
  const incomplete = { ...stored, status: null }

  it("saves a section while a tab that is a scope of its own misses its required field", async () => {
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { title: "Pie" },
        stored: incomplete,
      })
    ).toEqual([])
  })

  it("refuses the same save when the tab is part of its section's scope", async () => {
    const config = buildPostConfig((_post, delivery) => {
      delete delivery.validationScope
    })

    expect(
      await listSaveErrors("post", config, {
        document: { title: "Pie" },
        stored: incomplete,
      })
    ).toEqual(["status: Required"])
  })

  it("refuses an optional field of a scope whose required field is empty", async () => {
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { title: "Pie", reading_time: 4 },
        stored: incomplete,
      })
    ).toEqual(["status: Required"])
  })

  it("takes a required field of the scope the body leaves out from the stored document", async () => {
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { reading_time: 4 },
        stored,
      })
    ).toEqual([])
  })

  it("takes a tab that is a scope of its own once the save leaves all of it empty", async () => {
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { reading_time: null, status: null },
        stored: { ...stored, reading_time: 4 },
      })
    ).toEqual([])
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { status: null },
        stored,
      })
    ).toEqual([])
  })

  it("takes a tab that is a scope of its own while its other field keeps its default", async () => {
    const config = buildPostConfig((post, delivery) => {
      delivery.fields = ["layout", "status"]
      Object.assign(post.admin!.sections![2], { fields: ["reading_time"] })
    })

    expect(
      await listSaveErrors("post", config, {
        document: { layout: "standard", status: null },
        stored: { ...stored, layout: "wide" },
      })
    ).toEqual([])
    expect(
      await listSaveErrors("post", config, {
        document: { layout: "wide", status: null },
        stored: { ...stored, layout: "standard" },
      })
    ).toEqual(["status: Required"])
  })

  it("takes a tab that is a scope of its own left empty but for the slug the server filled", async () => {
    const config = buildPostConfig((post, delivery) => {
      const rest = post.admin!.sections![3]
      delivery.fields = ["slug", "status"]
      rest.fields = [
        "reading_time",
        ...rest.fields.filter((name) => name !== "slug"),
      ]
    })

    expect(
      await listSaveErrors("post", config, {
        document: { slug: "soup", status: null },
        stored: { ...stored, slug: "soup" },
        submitted_fields: ["slug", "status"],
        filled_slugs: ["slug"],
      })
    ).toEqual([])
  })

  it("checks a changed slug without the fields of its section", async () => {
    const config = buildPostConfig()
    const incompleteRest = { ...stored, notes: null }

    expect(
      await listSaveErrors("post", config, {
        document: { slug: "pie" },
        stored: incompleteRest,
      })
    ).toEqual([])
    expect(
      await listSaveErrors("post", config, {
        document: { slug: "Not a slug" },
        stored: incompleteRest,
      })
    ).toEqual(["slug: Use lowercase letters, digits and hyphens"])
  })

  it("refuses a required field emptied while a stored one of its tab stays filled", async () => {
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { status: null },
        stored: { ...stored, reading_time: 4 },
      })
    ).toEqual(["status: Required"])
  })

  it("refuses a section left empty, as only a part with the key may be", async () => {
    const config = buildPostConfig((post) => {
      Object.assign(post.fields!.cover, { serverValidation: z.string() })
    })

    expect(
      await listSaveErrors("post", config, {
        document: { cover: null, gallery: null },
        stored: { ...stored, cover: "cover.png" },
      })
    ).toEqual(["cover: Required"])
  })

  it("needs an empty tab that is a scope of its own for a publish", async () => {
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: {},
        stored: incomplete,
        submitted_fields: undefined,
      })
    ).toEqual(["status: Required"])
  })

  it("checks no field of a scope the body does not touch, its type included", async () => {
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { title: "Pie" },
        stored: { ...stored, status: "removed" },
      })
    ).toEqual([])
    expect(
      await listSaveErrors("post", buildPostConfig(), {
        document: { reading_time: 4 },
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
      const config = buildPostConfig((post, delivery) => {
        post.validationScope = ValidationScopeMode.DOCUMENT
        delete delivery.validationScope
      })

      expect(
        await listSaveErrors("post", config, {
          document,
          stored: incomplete,
        })
      ).toEqual(["status: Required"])
    }
  )

  it("creates a singleton from an empty body, unless a column the model requires is missing", async () => {
    expect(
      await listSaveErrors("site_settings", buildTestConfig(), {
        document: {},
      })
    ).toEqual([])
    expect(
      await listSaveErrors("footer", buildTestConfig(), { document: {} })
    ).toEqual(["title: Required"])
  })

  it("requires a column the model requires at a create, whatever scope the body touches", async () => {
    const config = buildTestConfig()
    config.collections.find(({ slug }) => slug === "footer")!.admin.sections = [
      { key: "title", label: "Title", fields: ["title"] },
      { key: "footer", label: "Footer", fields: [], areas: ["columns"] },
    ]

    expect(
      await listSaveErrors("footer", config, {
        document: {},
        areas: { columns: [] },
      })
    ).toEqual(["title: Required"])
  })

  it("saves one field of a list's document while another scope misses a required field", async () => {
    expect(
      await listSaveErrors("post_tag", buildTestConfig(), {
        document: { name: "Mild" },
        stored: { id: "tptag_1", name: "Spicy", mostra_status: "published" },
      })
    ).toEqual([])
  })

  it("checks a new document of a list whole, whatever the body names", async () => {
    expect(
      await listSaveErrors("post_tag", buildTestConfig(), {
        document: { name: "Mild" },
      })
    ).toEqual(["description: Required"])
  })

  it("checks a slug the server filled by its own field, without the rest of its scope", async () => {
    const config = buildPostConfig((post) => {
      post.fields!.featured = {
        type: FieldType.BOOLEAN,
        label: "Featured",
        serverValidation: z.boolean(),
      }
    })
    const submitted = ["title"]
    const filled_slugs = ["slug"]

    expect(
      await listSaveErrors("post", config, {
        document: { title: "Soup", slug: "soup" },
        submitted_fields: submitted,
        filled_slugs,
        stored,
      })
    ).toEqual([])
    expect(
      await listSaveErrors("post", config, {
        document: { title: "Soup", slug: "Not a slug" },
        submitted_fields: submitted,
        filled_slugs,
        stored,
      })
    ).toEqual(["slug: Use lowercase letters, digits and hyphens"])
  })

  it("checks no value the server added outside the scopes of a singleton's first save", async () => {
    const config = buildPostConfig((post) => {
      post.fields!.notes = {
        type: FieldType.TEXTAREA,
        label: "Notes",
        defaultValue: "Simmer",
      }
    })
    const document = {
      title: "Soup",
      notes: "Simmer",
      layout: "standard",
      status: null,
      featured: false,
    }

    expect(
      await listSaveErrors("post", config, {
        document,
        submitted_fields: ["title"],
      })
    ).toEqual([])
    expect(
      await listSaveErrors("post", config, {
        document,
        submitted_fields: ["title", "status", "reading_time"],
      })
    ).toEqual([])
    expect(
      await listSaveErrors("post", config, {
        document: { ...document, reading_time: 2 },
        submitted_fields: ["reading_time"],
      })
    ).toEqual(["status: Required"])
  })

  it("reads the default of a section that is not sent in a rule over two sections", async () => {
    const config = buildSiteSettingsConfig((siteSettings) => {
      siteSettings.serverValidation = z
        .object({ title: z.string().nullable() })
        .refine(({ title }) => title !== "Our shop", {
          path: ["announcement"],
          message: "Name the shop first",
        })
    })

    expect(
      await listSaveErrors("site_settings", config, {
        document: {
          title: "Our shop",
          announcement: "Free delivery",
          featured_post_id: null,
        },
        submitted_fields: ["announcement"],
      })
    ).toEqual(["announcement: Name the shop first"])
  })

  describe("the blocks of an area the body leaves out", () => {
    const sections = [{ id: "tcgrid_1", mostra_block_type: "card_grid" }]

    /**
     * Sets how many blocks the post's area takes.
     *
     * @param post - The post's config.
     */
    const pushAreaLimits = (post: CollectionConfig) => {
      Object.assign(post.areas!.sections, { minRows: 1, maxRows: 2 })
    }

    it("refuses too few or too many of them in a touched scope of a singleton", async () => {
      const config = buildPostConfig(pushAreaLimits)
      const document = { layout: "standard" }

      expect(
        await listSaveErrors("post", config, {
          document: { ...document, notes: "Simmer" },
          submitted_fields: ["layout"],
        })
      ).toEqual(["sections: Add at least 1 block"])
      expect(
        await listSaveErrors("post", config, {
          document,
          stored: { ...stored, sections: [] },
        })
      ).toEqual(["sections: Add at least 1 block"])
      expect(
        await listSaveErrors("post", config, {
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
        await listSaveErrors("post", buildPostConfig(pushAreaLimits), {
          document: { layout: "standard" },
          stored: { ...stored, sections },
        })
      ).toEqual([])
    })

    it("leaves them to the save of their own scope", async () => {
      expect(
        await listSaveErrors("post", buildPostConfig(pushAreaLimits), {
          document: { title: "Pie" },
          stored: { ...stored, sections: [] },
        })
      ).toEqual([])
    })

    it("does not count them in a list, whose create form shows no areas", async () => {
      const config = buildPostConfig((post) => {
        pushAreaLimits(post)
        delete post.singleton
      })

      expect(
        await listSaveErrors("post", config, {
          document: { layout: "standard" },
          stored: { ...stored, sections: [] },
        })
      ).toEqual([])
    })
  })

  describe("the rules over several fields", () => {
    it("refuses a save by a rule inside its scope while another scope is incomplete", async () => {
      const config = buildSiteSettingsConfig((siteSettings) => {
        siteSettings.admin.sections = [
          {
            key: "main",
            label: "Site settings",
            fields: ["title", "featured_post_id"],
          },
          {
            key: "announcement",
            label: "Announcement",
            fields: ["announcement"],
          },
        ]
        siteSettings.serverValidation = z
          .object({
            title: z.string().nullable(),
            featured_post_id: z.string().nullable(),
          })
          .refine(({ title, featured_post_id }) => !featured_post_id || title, {
            path: ["title"],
            message: "Name the post",
          })
      })

      expect(
        await listSaveErrors("site_settings", config, {
          document: { featured_post_id: "tpost_1" },
        })
      ).toEqual(["title: Name the post"])
    })

    it("reads the stored fields of another scope, and refuses at a field of the touched one", async () => {
      const config = buildTestConfig()
      const document = { title: "Featured" }

      expect(
        await listSaveErrors("site_settings", config, { document })
      ).toEqual(["title: Write the announcement first"])
      expect(
        await listSaveErrors("site_settings", config, {
          document,
          stored: { id: "tsset_1", announcement: "Free delivery" },
        })
      ).toEqual([])
    })

    it("leaves an error at a field of another scope to that scope's save", async () => {
      const config = buildSiteSettingsConfig((siteSettings) => {
        siteSettings.serverValidation = buildFailingRule(["announcement"])
      })

      expect(
        await listSaveErrors("site_settings", config, {
          document: { title: "Main" },
        })
      ).toEqual([])
      expect(
        await listSaveErrors("site_settings", config, {
          document: { announcement: "Free delivery" },
          stored: { id: "tsset_1", title: "Main" },
        })
      ).toEqual(["announcement: Broken rule"])
    })

    it("refuses at a field of another scope in a list", async () => {
      const config = buildSiteSettingsConfig((siteSettings) => {
        delete siteSettings.singleton
        siteSettings.serverValidation = buildFailingRule(["announcement"])
      })

      expect(
        await listSaveErrors("site_settings", config, {
          document: { title: "Main" },
          stored: { id: "tsset_1" },
        })
      ).toEqual(["announcement: Broken rule"])
    })

    it("refuses every save by a rule that names no field", async () => {
      const config = buildSiteSettingsConfig((siteSettings) => {
        siteSettings.serverValidation = buildFailingRule([])
      })

      expect(
        await listSaveErrors("site_settings", config, {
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
       * @param change - Changes the post's config in place.
       * @returns The errors, as one line each.
       */
      const listTitleErrors = (
        status: z.ZodType,
        value: string,
        change: (post: CollectionConfig) => void = () => undefined
      ) =>
        listSaveErrors(
          "post",
          buildPostConfig((post) => {
            post.serverValidation = z
              .object({ title: z.string().nullable(), status })
              .superRefine((values, context) =>
                context.addIssue({
                  code: "custom",
                  path: ["title"],
                  message: `Got ${values.status}`,
                })
              )
            change(post)
          }),
          { document: { title: "Pie" }, stored: { ...stored, status: value } }
        )

      it("gives the rule null for an option the config has dropped", async () => {
        const choice = z.enum(["reviewed", "draft"]).nullable()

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
            z.enum(["reviewed", "draft"]).nullable(),
            "removed",
            (post) => {
              post.fields!.status = {
                type: FieldType.TEXT,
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
      const config = buildSiteSettingsConfig((siteSettings) => {
        siteSettings.serverValidation = buildFailingRule(["announcement"])
        siteSettings.serverPublishValidation = buildFailingRule(["title"])
      })

      expect(
        await listSaveErrors("site_settings", config, {
          document: { title: "Main" },
        })
      ).toEqual(["title: Broken rule"])
    })
  })
})
