import { model } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { prepareRegistry } from "../prepare-registry"
import { BoldFeature } from "../../../../shared/rich-text/features/bold-feature"
import { DragHandleFeature } from "../../../../shared/rich-text/features/drag-handle-feature"
import { FullScreenFeature } from "../../../../shared/rich-text/features/full-screen-feature"
import { MarkdownShortcutsFeature } from "../../../../shared/rich-text/features/markdown-shortcuts-feature"
import { HeadingFeature } from "../../../../shared/rich-text/features/heading-feature"
import { InlineCodeFeature } from "../../../../shared/rich-text/features/inline-code-feature"
import { ItalicFeature } from "../../../../shared/rich-text/features/italic-feature"
import { LinkFeature } from "../../../../shared/rich-text/features/link-feature"
import { StrikethroughFeature } from "../../../../shared/rich-text/features/strikethrough-feature"
import { SubscriptFeature } from "../../../../shared/rich-text/features/subscript-feature"
import { SuperscriptFeature } from "../../../../shared/rich-text/features/superscript-feature"
import { UnderlineFeature } from "../../../../shared/rich-text/features/underline-feature"
import type {
  ResolvedRichTextFeature,
  RichTextFeature,
} from "../../../../shared/rich-text/types/feature"
import { MarkdownViewFeature } from "../../../../shared/rich-text/features/markdown-view-feature"
import { normalizeSlug } from "../../../../shared/slug/normalize-slug"
import { FileMediaProvider } from "../../../media-provider/file-media-provider"
import { buildTestConfig, TestArea } from "../../../__tests__/fixtures"
import type { ConfigText } from "../../../config/admin-shared/types/text"
import type {
  LayoutBlockSectionConfig,
  LayoutItemConfig,
  LayoutSectionConfig,
} from "../../../config/admin-shared/types/layout"
import type {
  CollectionAction,
  CollectionConfig,
} from "../../../config/admin-shared/types/collection"
import type { Config } from "../../../config/types/config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"
import { FieldRequired } from "../../../../shared/field/constants/field-required"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"
import { MediaReference } from "../../../../shared/media/constants/media-reference"
import { ActionType } from "../../../config/admin-shared/constants/action-type"
import { EditMode } from "../../../config/admin-shared/constants/edit-mode"
import { FieldType } from "../../../config/admin-shared/constants/field-type"
import { LayoutNodeType } from "../../../../shared/layout/constants/layout-node-type"
import { TransformSource } from "../../../field/admin-shared/constants/transform-source"

/**
 * Defines a document model holding every column the plugin writes, for configs a test breaks.
 *
 * @param name - The DML name.
 * @param overrides - Columns to replace or add, and the id's prefix.
 * @returns The model.
 */
const defineDocumentModel = (
  name: string,
  {
    prefix = "tdoc",
    columns = {},
  }: { prefix?: string; columns?: Record<string, any> } = {}
) =>
  model.define(name, {
    id: model.id(prefix ? { prefix } : {}).primaryKey(),
    title: model.text().nullable(),
    mostra_status: model.enum(["draft", "published"]).default("draft"),
    mostra_published_at: model.dateTime().nullable(),
    mostra_created_by: model.text().nullable(),
    mostra_updated_by: model.text().nullable(),
    ...columns,
  })

/** The test config's collections with areas, but the post. */
const COLLECTIONS_WITH_AREAS = [
  "footer",
  "page",
  "product_page",
  "product_settings",
]

/**
 * Builds the test config with the post's model replaced, its one field the model's `title`. The site
 * settings have no relationship to the post, whose model it no longer is. The footer, the pages and the
 * product settings are left out, so no collection has areas.
 *
 * @param documentModel - The model the post collection uses.
 * @returns The config.
 */
const buildConfigWithModel = (
  documentModel: ReturnType<typeof defineDocumentModel>
): Config => {
  const config = buildTestConfig()
  config.collections = config.collections.filter(
    ({ slug }) => !COLLECTIONS_WITH_AREAS.includes(slug)
  )
  config.collections[0] = {
    slug: "post",
    model: documentModel,
    labels: { singular: "Post", plural: "Posts" },
    fields: { title: { type: FieldType.TEXT, label: "Title" } },
    admin: {
      sections: [{ key: "post", label: "Post", fields: ["title"] }],
    },
  }
  const siteSettings = config.collections.find(
    ({ slug }) => slug === "site_settings"
  )!
  delete siteSettings.fields!.featured_post_id
  const announcementSection = siteSettings.admin
    .sections[1] as LayoutSectionConfig
  announcementSection.fields = announcementSection.fields.filter(
    (item) => item !== "featured_post_id"
  )

  return config
}

/**
 * Builds a config of one collection over a model with no translatable column, and no base language.
 *
 * @returns The config.
 */
const buildConfigWithoutTranslations = (): Config => {
  const { module, collections } = buildConfigWithModel(
    defineDocumentModel("test_doc")
  )

  return { module, collections: [collections[0]] }
}

/**
 * Builds the test config with the post, which has areas, made a singleton without drafts and without
 * a table, edited on its page.
 *
 * @returns The config.
 */
const buildPostSingletonConfig = (): Config => {
  const config = buildTestConfig()
  const post = config.collections[0]
  post.singleton = true
  post.drafts = false
  post.admin = { ...post.admin, table: undefined, edit: EditMode.PAGE }

  return config
}

/**
 * Builds a section holding the test post's fields other than the given ones, and its area, so a test
 * that lays out a few fields in sections of its own still places every field and area in one.
 *
 * @param config - The test config.
 * @param laidOut - The fields the test's own sections lay out.
 * @returns The section.
 */
const buildRestSection = (
  config: Config,
  laidOut: string[]
): LayoutSectionConfig => ({
  key: "rest",
  label: "Rest",
  fields: Object.keys(config.collections[0].fields!).filter(
    (name) => !laidOut.includes(name)
  ),
  areas: ["sections"],
})

/**
 * Builds the admin of a collection a test adds: one section holding the given fields and areas.
 *
 * @param fields - The section's fields.
 * @param areas - The section's areas.
 * @returns The collection's `admin`.
 */
const buildOneSectionAdmin = (
  fields: string[],
  areas?: string[]
): CollectionConfig["admin"] => ({
  sections: [{ key: "main", label: "Main", fields, ...(areas && { areas }) }],
})

describe("prepareRegistry", () => {
  it("resolves a valid config into a frozen registry", () => {
    const registry = prepareRegistry(buildTestConfig())

    expect(Object.isFrozen(registry)).toBe(true)
    expect(registry.module).toBe("testContent")
    expect(registry.collections.post).toMatchObject({
      key: "TestPost",
      inStore: true,
    })
  })

  it("gives a collection no drafts when its config leaves them out", () => {
    const registry = prepareRegistry(buildTestConfig())

    expect(registry.collections.post_tag.drafts).toBe(false)
  })

  it("makes a field a publish needs required always in a collection without drafts", () => {
    const { post_tag: tag, post } =
      prepareRegistry(buildTestConfig()).collections
    const findRequiredMode = (fields: typeof tag.fields, name: string) =>
      fields.find((field) => field.name === name)?.required

    expect(findRequiredMode(tag.fields, "description")).toBe("always")
    expect(findRequiredMode(post.fields, "title")).toBe("publish")
  })

  it("turns a collection's drafts on with drafts: true, and off with false", () => {
    const config = buildTestConfig()

    expect(prepareRegistry(config).collections.post.drafts).toBe(true)

    config.collections[0].drafts = false

    expect(prepareRegistry(config).collections.post.drafts).toBe(false)
  })

  it("keeps a collection a list when its config leaves singleton out", () => {
    const registry = prepareRegistry(buildTestConfig())

    expect(registry.collections.post_tag.singleton).toBe(false)
  })

  it("prepares a singleton without areas and drafts", () => {
    const registry = prepareRegistry(buildTestConfig())

    expect(registry.collections.site_settings.singleton).toBe(true)
  })

  it("prepares a singleton with areas edited on its page", () => {
    const post = prepareRegistry(buildPostSingletonConfig()).collections.post

    expect(post.singleton).toBe(true)
    expect(post.admin.edit).toBe("page")
    expect(post.areas.map(({ name }) => name)).toEqual(["sections"])
  })

  it("refuses a singleton edited on its page with drafts", () => {
    const config = buildPostSingletonConfig()
    config.collections[0].drafts = true

    expect(findRegistryError(config)).toContain(
      'collection "post": a singleton takes no "drafts: true"'
    )
  })

  it.each([EditMode.PAGE, EditMode.DRAWER])(
    "refuses a section without a label in a singleton edited in %s mode",
    (edit) => {
      const config = buildTestConfig()
      const siteSettings = config.collections.find(
        ({ slug }) => slug === "site_settings"
      )!
      const section = siteSettings.admin.sections[0] as LayoutSectionConfig
      siteSettings.admin = {
        ...siteSettings.admin,
        edit,
        sections: [{ ...section, label: undefined }],
      }

      expect(findRegistryError(config)).toContain(
        `collection "site_settings": a singleton's admin section [0] needs a "label", which titles the section`
      )
    }
  )

  it("refuses an unknown edit mode on a singleton", () => {
    const config = buildTestConfig()
    const siteSettings = config.collections.find(
      ({ slug }) => slug === "site_settings"
    )!
    siteSettings.admin = { ...siteSettings.admin, edit: "modal" as never }

    expect(findRegistryError(config)).toContain(
      'collection "site_settings": admin "edit" needs "page" or "drawer"'
    )
  })

  it("refuses a drawer for a collection with drafts", () => {
    const config = buildTestConfig()
    const link = config.collections.find(({ slug }) => slug === "menu_link")!
    link.drafts = true

    expect(findRegistryError(config)).toContain(
      'collection "menu_link": admin "edit" "drawer" takes no "drafts: true"'
    )
  })

  it("refuses a drawer for a collection with areas", () => {
    const config = buildTestConfig()
    config.collections[0].drafts = false
    config.collections[0].admin = {
      ...config.collections[0].admin,
      edit: EditMode.DRAWER,
    }

    expect(findRegistryError(config)).toContain(
      'collection "post": admin "edit" "drawer" cannot have areas'
    )
  })

  it("refuses an unknown edit mode", () => {
    const config = buildTestConfig()
    config.collections[1].admin = {
      ...config.collections[1].admin,
      edit: "modal" as never,
    }

    expect(findRegistryError(config)).toContain(
      'collection "post_tag": admin "edit" needs "page" or "drawer"'
    )
  })

  it.each([undefined, EditMode.PAGE, EditMode.DRAWER])(
    "refuses a singleton with a table, its edit mode %s",
    (edit) => {
      const config = buildTestConfig()
      const siteSettings = config.collections.find(
        ({ slug }) => slug === "site_settings"
      )!
      siteSettings.admin = {
        ...siteSettings.admin,
        edit,
        table: { columns: [{ field: "title" }] },
      }

      expect(findRegistryError(config)).toContain(
        'collection "site_settings": a singleton takes no admin "table", as it has no table'
      )
    }
  )

  it.each([EditMode.PAGE, EditMode.DRAWER])(
    "edits a singleton in %s mode when its config names it",
    (edit) => {
      const config = buildTestConfig()
      const siteSettings = config.collections.find(
        ({ slug }) => slug === "site_settings"
      )!
      siteSettings.admin = { ...siteSettings.admin, edit }

      expect(prepareRegistry(config).collections.site_settings.admin.edit).toBe(
        edit
      )
    }
  )

  it("edits a collection's rows on their page and gives it the default table when the config names neither", () => {
    const config = buildTestConfig()
    config.collections[0].admin = {
      useAsTitle: "title",
      sections: config.collections[0].admin.sections,
    }
    const {
      post,
      post_tag: tag,
      site_settings: siteSettings,
    } = prepareRegistry(config).collections

    expect(post.admin.edit).toBe("page")
    expect(post.admin.table).toEqual({
      columns: [
        { field: "title" },
        { system: "mostra_status" },
        { system: "updated_at" },
      ],
    })
    expect(tag.admin.table).toEqual({
      columns: [{ field: "name" }, { system: "updated_at" }],
    })
    expect(siteSettings.admin).not.toHaveProperty("table", expect.anything())
    expect(siteSettings.admin.edit).toBe("drawer")
  })

  it("titles the default table's rows by their id without useAsTitle", () => {
    const config = buildTestConfig()
    config.collections[0].admin = {
      sections: config.collections[0].admin.sections,
    }

    expect(prepareRegistry(config).collections.post.admin.table).toEqual({
      columns: [
        { system: "id" },
        { system: "mostra_status" },
        { system: "updated_at" },
      ],
    })
  })

  it("keeps the config's table, its labels prepared", () => {
    const config = buildTestConfig()
    config.collections[0].admin = {
      sections: config.collections[0].admin.sections,
      table: {
        columns: [
          { field: "layout", label: ({ t }) => t("post.layout") },
          { system: "updated_at", label: "Changed" },
        ],
        defaultSort: { column: "updated_at", direction: "desc" },
        pageSize: 50,
      },
    }

    expect(prepareRegistry(config).collections.post.admin.table).toEqual({
      columns: [
        {
          field: "layout",
          label: {
            type: "translation",
            key: "post.layout",
            ns: "cms-test",
          },
        },
        { system: "updated_at", label: "Changed" },
      ],
      defaultSort: { column: "updated_at", direction: "desc" },
      pageSize: 50,
    })
  })

  it("refuses a singleton with drafts", () => {
    const config = buildTestConfig()
    config.collections[1].singleton = true
    config.collections[1].drafts = true

    expect(findRegistryError(config)).toContain(
      'collection "post_tag": a singleton takes no "drafts: true"'
    )
  })

  it.each([
    ["title", "text"],
    ["reading_time", "number"],
    ["featured", "boolean"],
    ["published_on", "date"],
    ["layout", "select"],
    ["keywords", "text_list"],
    ["slug", "slug"],
    ["cover", "media"],
  ])("maps %s to the %s kind", (name, kind) => {
    const { fields } = prepareRegistry(buildTestConfig()).collections.post

    expect(fields.find((field) => field.name === name)?.kind).toBe(kind)
  })

  it("works out from the schemas when a field must be filled", () => {
    const { fields } = prepareRegistry(buildTestConfig()).collections.post
    const findRequiredMode = (name: string) =>
      fields.find((field) => field.name === name)?.required

    expect(findRequiredMode("notes")).toBe("always")
    expect(findRequiredMode("title")).toBe("publish")
    expect(findRequiredMode("reading_time")).toBeUndefined()
  })

  it("makes a field required always when its every-save schema refuses an empty value", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.title = {
      type: FieldType.TEXT,
      label: "Title",
      serverValidation: z.string(),
      serverPublishValidation: z.string(),
    }

    const { fields } = prepareRegistry(config).collections.post

    expect(fields.find(({ name }) => name === "title")?.required).toBe("always")
  })

  it("leaves a field optional when its schema lets an empty value through", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.title = {
      type: FieldType.TEXT,
      label: "Title",
      serverValidation: z.string().max(70).nullish(),
    }

    const { fields } = prepareRegistry(config).collections.post

    expect(fields.find(({ name }) => name === "title")).not.toHaveProperty(
      "required"
    )
  })

  it("accepts a validation that transforms a value of its field's type", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.notes = {
      type: FieldType.TEXTAREA,
      label: "Notes",
      serverValidation: z.string().transform((value) => value.trim()),
    }

    expect(() => prepareRegistry(config)).not.toThrow()
  })

  it("makes a nullable column required always when its field's schema says so", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.reading_time = {
      type: FieldType.NUMBER,
      label: "Reading time",
      serverValidation: z.number(),
    }

    const { fields } = prepareRegistry(config).collections.post

    expect(fields.find(({ name }) => name === "reading_time")?.required).toBe(
      "always"
    )
  })

  it("tells a slug built by normalizeSlug from one built by its own transform", () => {
    const config = buildTestConfig()
    const findSlugTransform = () =>
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "slug"
      )?.transformSource

    expect(findSlugTransform()).toBe(TransformSource.DEFAULT)

    config.collections[0].fields!.slug = {
      type: FieldType.SLUG,
      label: "Slug",
      from: "title",
      serverTransform: (text) => text,
    }

    expect(findSlugTransform()).toBe("custom")
  })

  it("builds the fields the config lists, in its order", () => {
    const config = buildTestConfig()
    const { notes, ...rest } = config.collections[0].fields!
    config.collections[0].fields = { notes, ...rest }

    const names = prepareRegistry(config).collections.post.fields.map(
      ({ name }) => name
    )

    expect(names).toEqual([
      "notes",
      "title",
      "slug",
      "reading_time",
      "featured",
      "published_on",
      "layout",
      "status",
      "keywords",
      "cover",
      "gallery",
      "body",
      "related_post_id",
      "tag_ids",
      "author_id",
      "excerpt",
      "product_ids",
    ])
  })

  it("makes no field of a column the config does not list", () => {
    const config = buildTestConfig()
    delete config.collections[0].fields!.reading_time
    const postSection = config.collections[0].admin
      .sections[0] as LayoutSectionConfig
    postSection.fields = postSection.fields.filter(
      (item) => item !== "reading_time"
    )

    const names = prepareRegistry(config).collections.post.fields.map(
      ({ name }) => name
    )

    expect(names).not.toContain("reading_time")
    expect(names).not.toContain("extra")
  })

  it("accepts a json metadata column and keeps it out of the fields", () => {
    const { fields } = prepareRegistry(buildTestConfig()).collections.post

    expect(fields.map(({ name }) => name)).not.toContain("metadata")
  })

  it("takes each field's type, label and options from its config", () => {
    const { fields } = prepareRegistry(buildTestConfig()).collections.post
    const findField = (name: string) =>
      fields.find((each) => each.name === name)

    expect(findField("cover")).toMatchObject({
      kind: FieldType.MEDIA,
      label: "Cover",
    })
    expect(findField("notes")).toMatchObject({
      kind: FieldType.TEXT,
      multiline: true,
    })
    expect(findField("layout")).toMatchObject({
      kind: FieldType.SELECT,
      options: [
        { value: "standard", label: "Standard" },
        { value: "wide", label: "Wide" },
      ],
    })
  })

  it("lets a select or a combobox be emptied when its column takes null", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.COMBOBOX,
      label: "Cover",
      options: { hook: "covers" },
    }
    const { fields } = prepareRegistry(config).collections.post
    const findField = (name: string) =>
      fields.find((each) => each.name === name)

    expect(findField("status")).toMatchObject({
      kind: FieldType.SELECT,
      clearable: true,
    })
    expect(findField("cover")).toMatchObject({
      kind: FieldType.COMBOBOX,
      clearable: true,
    })
    expect(findField("layout")).toMatchObject({ clearable: false })
  })

  it("takes from the config that a field cannot be emptied", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.COMBOBOX,
      label: "Cover",
      options: { hook: "covers" },
      admin: { clearable: false },
    }

    expect(
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "cover"
      )
    ).toMatchObject({ clearable: false })
  })

  it("keeps the hook a combobox on a text column takes its options from", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.COMBOBOX,
      label: "Cover",
      options: { hook: "covers" },
    }

    expect(
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "cover"
      )
    ).toMatchObject({ kind: FieldType.COMBOBOX, options: { hook: "covers" } })
  })

  it("keeps a built-in hook the plugin ships", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.COMBOBOX,
      label: "Cover",
      options: { hook: "mostra:products" },
    }

    expect(
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "cover"
      )
    ).toMatchObject({
      kind: FieldType.COMBOBOX,
      options: { hook: "mostra:products" },
    })
  })

  it("keeps a combobox of several values on an array column, with its max", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.keywords = {
      type: FieldType.COMBOBOX,
      label: "Keywords",
      multiple: true,
      max: 3,
      options: [
        { value: "red", label: "Red" },
        { value: "warm", label: "Warm" },
      ],
    }

    expect(
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "keywords"
      )
    ).toMatchObject({ kind: FieldType.COMBOBOX, multiple: true, max: 3 })
  })

  it("takes admin.clearable with multiple on a column that takes no null, as it has no effect there", () => {
    const config = buildConfigWithModel(
      defineDocumentModel("test_tagged", { columns: { tags: model.array() } })
    )
    config.collections[0].fields!.tags = {
      type: FieldType.COMBOBOX,
      label: "Tags",
      multiple: true,
      options: [{ value: "red", label: "Red" }],
      serverValidation: z.array(z.string()),
      admin: { clearable: true },
    }
    config.collections[0].admin.sections[0].fields.push("tags")

    expect(() => prepareRegistry(config)).not.toThrow()
  })

  it("keeps the options a combobox on an enum column lists", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.layout = {
      type: FieldType.COMBOBOX,
      label: "Layout",
      options: [{ value: "standard", label: "Standard" }],
      defaultValue: "standard",
    }

    expect(
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "layout"
      )
    ).toMatchObject({
      kind: FieldType.COMBOBOX,
      options: [{ value: "standard", label: "Standard" }],
    })
  })

  it("takes a field's description from its admin hints", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.reading_time = {
      type: FieldType.NUMBER,
      label: "Reading time",
      admin: { description: "How many people it feeds" },
    }

    expect(
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "reading_time"
      )?.description
    ).toBe("How many people it feeds")
  })

  it("keeps a text field's recommended length and placeholder source", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.notes = {
      type: FieldType.TEXTAREA,
      label: "Notes",
      serverValidation: z.string(),
      admin: { recommendedLength: 160, placeholderFrom: "title" },
    }

    expect(
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "notes"
      )
    ).toMatchObject({ recommendedLength: 160, placeholderFrom: "title" })
  })

  it("records the scalar columns, CMS and system ones included", () => {
    const { columns } = prepareRegistry(buildTestConfig()).collections.post

    expect(columns).toEqual(
      expect.arrayContaining(["title", "mostra_status", "updated_at"])
    )
    for (const name of ["extra", "metadata", "keywords", "mostra_areas"]) {
      expect(columns).not.toContain(name)
    }
  })

  it("accepts every system column in the documents table", () => {
    const config = buildTestConfig()
    config.collections[0].admin = {
      useAsTitle: "title",
      sections: config.collections[0].admin.sections,
      table: {
        columns: [
          { system: "id" },
          { system: "mostra_status" },
          { system: "mostra_published_version" },
          { system: "created_at" },
          { system: "updated_at" },
        ],
        defaultSort: { column: "created_at", direction: "asc" },
      },
    }

    expect(findRegistryError(config)).toBe("")
  })

  it("records the form's sections, in the main column unless placed on the side", () => {
    const config = buildTestConfig()
    const rest = buildRestSection(config, [
      "reading_time",
      "published_on",
      "keywords",
    ])
    config.collections[0].admin = {
      sections: [
        {
          key: "writing",
          label: "Writing",
          fields: ["reading_time", "published_on"],
        },
        {
          key: "keywords",
          label: "Keywords",
          fields: ["keywords"],
          position: ColumnPosition.SIDE,
        },
        rest,
      ],
    }

    expect(prepareRegistry(config).collections.post.admin.sections).toEqual([
      {
        key: "writing",
        label: "Writing",
        fields: ["reading_time", "published_on"],
        position: ColumnPosition.MAIN,
        edit: EditMode.PAGE,
        sharesPage: false,
      },
      {
        key: "keywords",
        label: "Keywords",
        fields: ["keywords"],
        position: ColumnPosition.SIDE,
        edit: EditMode.PAGE,
        sharesPage: false,
      },
      {
        ...rest,
        position: ColumnPosition.MAIN,
        edit: EditMode.PAGE,
        sharesPage: false,
      },
    ])
  })

  it("records a section's groups and rows as the config writes them", () => {
    const config = buildTestConfig()
    const fields: LayoutItemConfig[] = [
      { type: LayoutNodeType.ROW, fields: ["reading_time", "published_on"] },
      {
        type: LayoutNodeType.GROUP,
        label: "Cover",
        description: "Shown above the post",
        fields: [
          "cover",
          { type: LayoutNodeType.ROW, fields: ["featured", "keywords"] },
        ],
      },
    ]
    config.collections[0].admin = {
      sections: [
        { key: "writing", label: "Writing", fields },
        buildRestSection(config, [
          "reading_time",
          "published_on",
          "cover",
          "featured",
          "keywords",
        ]),
      ],
    }

    expect(prepareRegistry(config).collections.post.admin.sections[0]).toEqual({
      key: "writing",
      label: "Writing",
      fields,
      position: ColumnPosition.MAIN,
      edit: EditMode.PAGE,
      sharesPage: false,
    })
  })

  it("records a section's tabs and collapsibles as the config writes them", () => {
    const config = buildTestConfig()
    const fields: LayoutItemConfig[] = [
      {
        type: LayoutNodeType.TABS,
        tabs: [
          { label: "Basics", fields: ["reading_time", "published_on"] },
          {
            label: "Cover",
            description: "Shown above the post",
            fields: [
              {
                type: LayoutNodeType.COLLAPSIBLE,
                label: "Image",
                initCollapsed: true,
                fields: [
                  "cover",
                  {
                    type: LayoutNodeType.ROW,
                    fields: ["featured", "keywords"],
                  },
                ],
              },
            ],
          },
        ],
      },
    ]
    config.collections[0].admin = {
      sections: [
        { key: "writing", label: "Writing", fields },
        buildRestSection(config, [
          "reading_time",
          "published_on",
          "cover",
          "featured",
          "keywords",
        ]),
      ],
    }

    expect(prepareRegistry(config).collections.post.admin.sections[0]).toEqual({
      key: "writing",
      label: "Writing",
      fields,
      position: ColumnPosition.MAIN,
      edit: EditMode.PAGE,
      sharesPage: false,
    })
  })

  it("records a component node of one field, in a group, and one mapping keys to fields", () => {
    const config = buildTestConfig()
    const fields: LayoutItemConfig[] = [
      {
        type: LayoutNodeType.GROUP,
        label: "Editorial",
        fields: [
          {
            type: LayoutNodeType.COMPONENT,
            component: "swatch",
            fields: ["title"],
          },
        ],
      },
      {
        type: LayoutNodeType.COMPONENT,
        component: "pair",
        fields: { minutes: "reading_time", highlight: "featured" },
      },
    ]
    config.collections[0].admin = {
      sections: [
        { key: "writing", label: "Writing", fields },
        buildRestSection(config, ["title", "reading_time", "featured"]),
      ],
    }

    expect(prepareRegistry(config).collections.post.admin.sections[0]).toEqual({
      key: "writing",
      label: "Writing",
      fields,
      position: ColumnPosition.MAIN,
      edit: EditMode.PAGE,
      sharesPage: false,
    })
  })

  it("records a component node in a section, a tab and a collapsible as the config writes it", () => {
    const config = buildTestConfig()
    const buildComponentNode = (fields: string[]) =>
      ({ type: LayoutNodeType.COMPONENT, component: "pair", fields }) as const
    const fields: LayoutItemConfig[] = [
      buildComponentNode(["title", "reading_time"]),
      {
        type: LayoutNodeType.TABS,
        tabs: [
          {
            label: "Editorial",
            fields: [buildComponentNode(["featured", "layout"])],
          },
          {
            label: "More",
            fields: [
              {
                type: LayoutNodeType.COLLAPSIBLE,
                label: "Notes",
                fields: [buildComponentNode(["notes", "keywords"])],
              },
            ],
          },
        ],
      },
    ]
    config.collections[0].admin = {
      sections: [
        { key: "writing", label: "Writing", fields },
        buildRestSection(config, [
          "title",
          "reading_time",
          "featured",
          "layout",
          "notes",
          "keywords",
        ]),
      ],
    }

    expect(prepareRegistry(config).collections.post.admin.sections[0]).toEqual({
      key: "writing",
      label: "Writing",
      fields,
      position: ColumnPosition.MAIN,
      edit: EditMode.PAGE,
      sharesPage: false,
    })
  })

  it("locks a slug on the document page unless its field turns the lock off", () => {
    const config = buildTestConfig()
    const findLockOnEdit = () =>
      prepareRegistry(config).collections.post.fields.find(
        ({ name }) => name === "slug"
      )?.lockOnEdit

    expect(findLockOnEdit()).toBe(true)

    config.collections[0].fields!.slug = {
      type: FieldType.SLUG,
      label: "Slug",
      from: "title",
      admin: { lockOnEdit: false },
    }

    expect(findLockOnEdit()).toBe(false)
  })

  it("stops at the first problem", () => {
    const config = buildTestConfig()
    config.collections[0].fields = {
      nope: {
        type: FieldType.TEXT,
        label: "Nope",
        serverPublishValidation: z.string(),
      },
      gone: { type: FieldType.TEXT, label: "Gone" },
    }

    const message = findRegistryError(config)

    expect(message).toContain('"nope" is not a column')
    expect(message).not.toContain('"gone"')
  })

  it.each<[string, (config: Config) => void, string]>([
    [
      "a slug that is not snake_case",
      (config) => {
        config.collections[0].slug = "Bad-Slug"
      },
      "not snake_case",
    ],
    [
      "a model that is not a DML model",
      (config) => {
        config.collections[0].model = {} as never
      },
      '"model" is not a DML model',
    ],
    [
      "a useAsTitle that is not a field",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          useAsTitle: "nope",
        }
      },
      'admin "useAsTitle" "nope" is not a field',
    ],
    [
      "a table column naming no field",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: { columns: [{ field: "created_at" }] },
        }
      },
      'admin "table" column [0] "field" "created_at" is not a field',
    ],
    [
      "a table column holding an array",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: { columns: [{ field: "keywords" }] },
        }
      },
      'admin "table" column [0] "field" "keywords" is not a scalar column',
    ],
    [
      "an unknown system column",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: { columns: [{ system: "deleted_at" as never }] },
        }
      },
      'admin "table" column [0] needs a "field" or a "system" of id, mostra_status, mostra_published_version, created_at, updated_at',
    ],
    [
      "a table with no columns",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: { columns: [] },
        }
      },
      'admin "table" needs a list of columns',
    ],
    [
      "a column shown twice",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: { columns: [{ field: "title" }, { field: "title" }] },
        }
      },
      'admin "table" shows "title" more than once',
    ],
    [
      "a first order by a column the table lacks",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: {
            columns: [{ field: "title" }],
            defaultSort: { column: "slug", direction: "asc" },
          },
        }
      },
      'admin "table" defaultSort "slug" is no sortable column of the table',
    ],
    [
      "a first order by a column that does not sort",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: {
            columns: [{ field: "title", sortable: false }, { system: "id" }],
            defaultSort: { column: "title", direction: "asc" },
          },
        }
      },
      'admin "table" defaultSort "title" is no sortable column of the table',
    ],
    [
      "a first order with an unknown direction",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: {
            columns: [{ field: "title" }],
            defaultSort: { column: "title", direction: "up" as never },
          },
        }
      },
      'admin "table" defaultSort needs a direction of asc or desc',
    ],
    [
      "a page size out of range",
      (config) => {
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: { columns: [{ field: "title" }], pageSize: 500 },
        }
      },
      'admin "table" pageSize needs a whole number from 1 to 100',
    ],
    [
      "a section naming a hidden field",
      (config) => {
        config.collections[0].admin = {
          sections: [{ key: "extra", label: "Extra", fields: ["extra"] }],
        }
      },
      'admin section "Extra" names "extra", which is not an editable field',
    ],
    [
      "a field in two sections",
      (config) => {
        config.collections[0].admin = {
          sections: [
            { key: "writing", label: "Writing", fields: ["reading_time"] },
            { key: "reading", label: "Reading", fields: ["reading_time"] },
          ],
        }
      },
      '"reading_time" is in more than one admin section',
    ],
    [
      "a section without fields",
      (config) => {
        config.collections[0].admin = {
          sections: [{ key: "empty", label: "Empty", fields: [] }],
        }
      },
      'admin section "Empty" lists no fields',
    ],
    [
      "a group in a group",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.GROUP,
                  label: "Outer",
                  fields: [
                    {
                      type: LayoutNodeType.GROUP,
                      label: "Inner",
                      fields: ["reading_time"],
                    },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a group cannot sit in a group',
    ],
    [
      "a group in a row",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.ROW,
                  fields: [
                    "reading_time",
                    {
                      type: LayoutNodeType.GROUP,
                      label: "Inner",
                      fields: ["featured"],
                    },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a group cannot sit in a row',
    ],
    [
      "a row of one field",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [{ type: LayoutNodeType.ROW, fields: ["reading_time"] }],
            },
          ],
        }
      },
      'admin section "Writing": a row needs at least two fields',
    ],
    [
      "a group without fields",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                { type: LayoutNodeType.GROUP, label: "Cover", fields: [] },
              ],
            },
          ],
        }
      },
      'admin section "Writing": a group "Cover" lists no fields',
    ],
    [
      "a JS config's row without fields",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                { type: LayoutNodeType.ROW },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a row needs at least two fields',
    ],
    [
      "a JS config's group without fields",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "cover",
              label: "Cover",
              fields: [
                { type: LayoutNodeType.GROUP, label: "Image" },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Cover": a group "Image" lists no fields',
    ],
    [
      "tabs in tabs",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.TABS,
                  tabs: [
                    {
                      label: "A",
                      fields: [
                        {
                          type: LayoutNodeType.TABS,
                          tabs: [
                            { label: "C", fields: ["reading_time"] },
                            { label: "D", fields: ["featured"] },
                          ],
                        },
                      ],
                    },
                    { label: "B", fields: ["published_on"] },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": tabs cannot sit in a tab',
    ],
    [
      "a collapsible in a collapsible",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COLLAPSIBLE,
                  label: "Outer",
                  fields: [
                    {
                      type: LayoutNodeType.COLLAPSIBLE,
                      label: "Inner",
                      fields: ["reading_time"],
                    },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a collapsible cannot sit in a collapsible',
    ],
    [
      "tabs in a group",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.GROUP,
                  label: "Cover",
                  fields: [
                    {
                      type: LayoutNodeType.TABS,
                      tabs: [
                        { label: "A", fields: ["reading_time"] },
                        { label: "B", fields: ["featured"] },
                      ],
                    },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": tabs cannot sit in a group',
    ],
    [
      "a component node in a row",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.ROW,
                  fields: [
                    "title",
                    {
                      type: LayoutNodeType.COMPONENT,
                      component: "pair",
                      fields: ["reading_time", "featured"],
                    },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a component cannot sit in a row',
    ],
    [
      "a group in a component node",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: [
                    "reading_time",
                    {
                      type: LayoutNodeType.GROUP,
                      label: "Inner",
                      fields: ["featured"],
                    },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a group cannot sit in a component',
    ],
    [
      "a component node in a component node",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: [
                    "title",
                    {
                      type: LayoutNodeType.COMPONENT,
                      component: "inner",
                      fields: ["reading_time", "featured"],
                    },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a component cannot sit in a component',
    ],
    [
      "a component node mapping an empty key",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: { " ": "reading_time" },
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": component "pair" maps each key it reads to a field name',
    ],
    [
      "a component node naming a field twice",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: ["reading_time", "reading_time"],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": component "pair" names "reading_time" twice',
    ],
    [
      "a component node with no fields",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: [],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": component "pair" lists no fields',
    ],
    [
      "a component node mapping a field not of the model",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: { minutes: "duration" },
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing" names "duration", which is not an editable field',
    ],
    [
      "a component node with an empty name",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: " ",
                  fields: ["reading_time", "featured"],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a component node needs the name of a registered component',
    ],
    [
      "a component node owning a slug",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: ["title", "slug"],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a component node cannot own the slug field "slug", as the CMS draws its input',
    ],
    [
      "a component node owning a media field",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "pair",
                  fields: ["title", "cover"],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a component node cannot own the media field "cover", as the CMS draws its input',
    ],
    [
      "tabs of one tab",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.TABS,
                  tabs: [{ label: "A", fields: ["reading_time"] }],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": tabs need at least two tabs',
    ],
    [
      "a JS config's tabs without tabs",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                { type: LayoutNodeType.TABS },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": tabs need at least two tabs',
    ],
    [
      "a tab without fields",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.TABS,
                  tabs: [
                    { label: "A", fields: ["reading_time"] },
                    { label: "Empty", fields: [] },
                  ],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a tab "Empty" lists no fields',
    ],
    [
      "a collapsible without fields",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.COLLAPSIBLE,
                  label: "Image",
                  fields: [],
                },
              ] as unknown as LayoutItemConfig[],
            },
          ],
        }
      },
      'admin section "Writing": a collapsible "Image" lists no fields',
    ],
    [
      "a tab naming a hidden field",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.TABS,
                  tabs: [
                    { label: "A", fields: ["reading_time"] },
                    { label: "B", fields: ["extra"] },
                  ],
                },
              ],
            },
          ],
        }
      },
      'admin section "Writing" names "extra", which is not an editable field',
    ],
    [
      "a group naming a hidden field",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                {
                  type: LayoutNodeType.GROUP,
                  label: "Cover",
                  fields: ["extra"],
                },
              ],
            },
          ],
        }
      },
      'admin section "Writing" names "extra", which is not an editable field',
    ],
    [
      "a field in a row and outside it",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "writing",
              label: "Writing",
              fields: [
                "reading_time",
                {
                  type: LayoutNodeType.ROW,
                  fields: ["reading_time", "published_on"],
                },
              ],
            },
          ],
        }
      },
      '"reading_time" is in more than one admin section',
    ],
    [
      "a json column listed as a field",
      (config) => {
        config.collections[0].fields!.extra = {
          type: FieldType.TEXT,
          label: "Extra",
        }
      },
      'field "extra" of type "text" cannot sit on a json column',
    ],
    [
      "a field without a label",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: FieldType.NUMBER,
        } as never
      },
      'field "reading_time" needs a label',
    ],
    [
      "a field of an unknown type",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: "stepper",
          label: "Reading time",
        } as never
      },
      'field "reading_time" has the type "stepper", which is not a field type',
    ],
    [
      "a field type on a column of another kind",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: FieldType.TEXT,
          label: "Reading time",
        }
      },
      'field "reading_time" of type "text" cannot sit on a number column',
    ],
    [
      "a select without options",
      (config) => {
        config.collections[0].fields!.layout = {
          type: FieldType.SELECT,
          label: "Layout",
          options: [],
        }
      },
      'select "layout" needs options',
    ],
    [
      "a select with an option of an empty value",
      (config) => {
        config.collections[0].fields!.status = {
          type: FieldType.SELECT,
          label: "Status",
          options: [
            { value: "", label: "None" },
            { value: "reviewed", label: "Reviewed" },
          ],
        }
      },
      'select "status" has an option with an empty value; admin.clearable lets the editor empty the field',
    ],
    [
      "a select repeating an option",
      (config) => {
        config.collections[0].fields!.layout = {
          type: FieldType.SELECT,
          label: "Layout",
          options: [
            { value: "standard", label: "Standard" },
            { value: "standard", label: "Simple" },
          ],
        }
      },
      'select "layout" repeats an option',
    ],
    [
      "a select offering a value its enum column does not allow",
      (config) => {
        config.collections[0].fields!.layout = {
          type: FieldType.SELECT,
          label: "Layout",
          options: [{ value: "medium", label: "Medium" }],
        }
      },
      'select "layout" offers "medium", which its column does not allow',
    ],
    [
      "a clearable select on a column that takes no null",
      (config) => {
        config.collections[0].fields!.layout = {
          type: FieldType.SELECT,
          label: "Layout",
          options: [{ value: "standard", label: "Standard" }],
          admin: { clearable: true },
        }
      },
      'select "layout" takes admin.clearable only on a nullable column',
    ],
    [
      "a select taking its options from a hook",
      (config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.SELECT,
          label: "Cover",
          options: { hook: "covers" },
        } as never
      },
      'select "cover" lists its options; options from a hook need type "combobox"',
    ],
    [
      "a combobox without options",
      (config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.COMBOBOX,
          label: "Cover",
          options: [],
        }
      },
      'combobox "cover" needs options',
    ],
    [
      "a combobox naming an empty hook",
      (config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.COMBOBOX,
          label: "Cover",
          options: { hook: " " },
        }
      },
      'combobox "cover" needs a hook name',
    ],
    [
      "a combobox naming a built-in hook the plugin does not ship",
      (config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.COMBOBOX,
          label: "Cover",
          options: { hook: "mostra:product" },
        }
      },
      'combobox "cover" names "mostra:product", which is no built-in hook. The plugin ships: mostra:products, mostra:product-categories',
    ],
    [
      "a combobox taking its options from a hook on an enum column",
      (config) => {
        config.collections[0].fields!.layout = {
          type: FieldType.COMBOBOX,
          label: "Layout",
          options: { hook: "difficulties" },
        }
      },
      'combobox "layout" takes its options from a hook, so its column must be text, not an enum',
    ],
    [
      "a combobox of several values on a text column",
      (config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.COMBOBOX,
          label: "Cover",
          multiple: true,
          options: { hook: "covers" },
        }
      },
      'combobox "cover" holds several values only on an array column, with multiple: true, and one value on a text or an enum column',
    ],
    [
      "a combobox of one value on an array column",
      (config) => {
        config.collections[0].fields!.keywords = {
          type: FieldType.COMBOBOX,
          label: "Keywords",
          options: { hook: "keywords" },
        }
      },
      'combobox "keywords" holds several values only on an array column, with multiple: true, and one value on a text or an enum column',
    ],
    [
      "a combobox with max but not multiple",
      (config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.COMBOBOX,
          label: "Cover",
          max: 3,
          options: { hook: "covers" },
        }
      },
      'combobox "cover" takes max as a positive whole number, only with multiple: true',
    ],
    [
      "a combobox with a max that is not a positive whole number",
      (config) => {
        config.collections[0].fields!.keywords = {
          type: FieldType.COMBOBOX,
          label: "Keywords",
          multiple: true,
          max: 0,
          options: { hook: "keywords" },
        }
      },
      'combobox "keywords" takes max as a positive whole number, only with multiple: true',
    ],
    [
      "a CMS column listed as a field",
      (config) => {
        config.collections[0].fields!.mostra_status = {
          type: FieldType.TEXT,
          label: "Status",
        }
      },
      '"mostra_status" is managed by the CMS, so it cannot be a field',
    ],
    ...["mostra_published_at", "mostra_created_by", "mostra_updated_by"].map(
      (name): [string, (config: Config) => void, string] => [
        `${name} listed as a field`,
        (config) => {
          config.collections[0].fields![name] = {
            type: FieldType.TEXT,
            label: "Own",
          }
        },
        `"${name}" is managed by the CMS, so it cannot be a field`,
      ]
    ),
    [
      "a block's rank listed as a field",
      (config) => {
        config.blocks![0].fields!.mostra_rank = {
          type: FieldType.NUMBER,
          label: "Rank",
        }
      },
      'block "card_grid": "mostra_rank" is managed by the CMS, so it cannot be a field',
    ],
    [
      "metadata listed as a field",
      (config) => {
        config.collections[0].fields!.metadata = {
          type: FieldType.TEXT,
          label: "Metadata",
        }
      },
      '"metadata" is managed by the CMS, so it cannot be a field',
    ],
    [
      "a column the model requires that the config leaves out",
      (config) => {
        delete config.collections[0].fields!.notes
      },
      '"notes" is required by its column, so the config must list it in fields',
    ],
    [
      "a slug field on a column that is not text",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: FieldType.SLUG,
          label: "Slug",
          from: "title",
        }
      },
      'slug "reading_time" needs a text column',
    ],
    [
      "a slug built from a column that is not text",
      (config) => {
        config.collections[0].fields!.slug = {
          type: FieldType.SLUG,
          label: "Slug",
          from: "reading_time",
        }
      },
      'slug "slug" is built from "reading_time", which is not a text column',
    ],
    [
      "a column the database requires with a field required only at a publish",
      (config) => {
        config.collections[0].fields!.notes = {
          type: FieldType.TEXTAREA,
          label: "Notes",
          serverPublishValidation: z.string(),
        }
      },
      '"notes" is required by its column, so its field needs a "defaultValue", or a "serverValidation" that refuses an empty value',
    ],
    [
      "a column the database requires with a schema that lets an empty value through",
      (config) => {
        config.collections[0].fields!.notes = {
          type: FieldType.TEXTAREA,
          label: "Notes",
          serverValidation: z.string().nullish(),
        }
      },
      '"notes" is required by its column, so its field needs a "defaultValue", or a "serverValidation" that refuses an empty value',
    ],
    [
      "a required key, which the schemas replaced",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: FieldType.NUMBER,
          label: "Reading time",
          required: FieldRequired.ALWAYS,
        } as never
      },
      'field "reading_time" takes no "required": its "serverValidation" or "serverPublishValidation" says whether it must be filled',
    ],
    [
      "a publish schema that is not a Zod schema",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: FieldType.NUMBER,
          label: "Reading time",
          serverPublishValidation: { min: 1 } as never,
        }
      },
      '"reading_time" has a "serverPublishValidation" that is not a Zod schema',
    ],
    [
      "a validation that is not a Zod schema",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: FieldType.NUMBER,
          label: "Reading time",
          serverValidation: { min: 1 } as never,
        }
      },
      '"reading_time" has a "serverValidation" that is not a Zod schema',
    ],
    [
      "a validation of another type than its field",
      (config) => {
        config.collections[0].fields!.reading_time = {
          type: FieldType.NUMBER,
          label: "Reading time",
          serverValidation: z.string(),
        }
      },
      '"reading_time" is a number field, so its "serverValidation" must describe a number',
    ],
    [
      "a date's validation describing a Date, which reaches it as text",
      (config) => {
        config.collections[0].fields!.published_on = {
          type: FieldType.DATE,
          label: "Published on",
          serverValidation: z.date(),
        }
      },
      '"published_on" is a date field, so its "serverValidation" must describe a string',
    ],
    [
      "a list's validation describing one value",
      (config) => {
        config.collections[0].fields!.gallery = {
          type: FieldType.MEDIA,
          label: "Gallery",
          stores: MediaReference.ID,
          multiple: true,
          serverPublishValidation: z.string(),
        }
      },
      '"gallery" is a media field, so its "serverPublishValidation" must describe an array',
    ],
    [
      "a validation transforming another type than its field",
      (config) => {
        config.collections[0].fields!.notes = {
          type: FieldType.TEXTAREA,
          label: "Notes",
          serverValidation: z.number().transform(String),
        }
      },
      '"notes" is a text field, so its "serverValidation" must describe a string',
    ],
    [
      "a collection without labels, as a JS config can leave them out",
      (config) => {
        delete (config.collections[0] as { labels?: unknown }).labels
      },
      'collection "post": "labels" needs a singular and a plural',
    ],
    [
      "a block type without labels, as a JS config can leave them out",
      (config) => {
        delete (config.blocks![0] as { labels?: unknown }).labels
      },
      'block "card_grid": "labels" needs a singular and a plural',
    ],
    [
      "a transform that is not a function",
      (config) => {
        config.collections[0].fields!.slug = {
          type: FieldType.SLUG,
          label: "Slug",
          from: "title",
          serverTransform: "kebab" as never,
        }
      },
      'slug "slug" has a "serverTransform" that is not a function',
    ],
    [
      "a recommended length that is not a positive whole number",
      (config) => {
        config.collections[0].fields!.notes = {
          type: FieldType.TEXTAREA,
          label: "Notes",
          serverValidation: z.string(),
          admin: { recommendedLength: 0 },
        }
      },
      'field "notes" takes admin.recommendedLength as a positive whole number',
    ],
    [
      "a placeholder taken from a field that is not text",
      (config) => {
        config.collections[0].fields!.notes = {
          type: FieldType.TEXTAREA,
          label: "Notes",
          serverValidation: z.string(),
          admin: { placeholderFrom: "reading_time" },
        }
      },
      'field "notes" takes its placeholder from "reading_time", which is not another text field',
    ],
    [
      "a placeholder taken from the field itself",
      (config) => {
        config.collections[0].fields!.notes = {
          type: FieldType.TEXTAREA,
          label: "Notes",
          serverValidation: z.string(),
          admin: { placeholderFrom: "notes" },
        }
      },
      'field "notes" takes its placeholder from "notes", which is not another text field',
    ],
    [
      "an id prefix used by another collection",
      (config) => {
        config.collections.push({
          slug: "article",
          model: defineDocumentModel("test_article", { prefix: "tpost" }),
          labels: { singular: "Article", plural: "Articles" },
          fields: { title: { type: FieldType.TEXT, label: "Title" } },
          admin: buildOneSectionAdmin(["title"]),
        })
      },
      'collection "article": id prefix "tpost" is already used by collection "post"',
    ],
    [
      "a model's rule that is not a Zod schema",
      (config) => {
        config.collections[0].serverValidation = { title: "required" } as never
      },
      'collection "post": "serverValidation" is not a Zod schema',
    ],
    [
      "a model's rule that is no object",
      (config) => {
        config.collections[0].serverPublishValidation = z.string() as never
      },
      'collection "post": "serverPublishValidation" must be a z.object() of the model\'s fields, without a transform or a preprocess around it',
    ],
    [
      "a model's rule with a transform around its object",
      (config) => {
        config.collections[0].serverValidation = z
          .object({ title: z.string().nullable() })
          .transform((values) => values) as never
      },
      'collection "post": "serverValidation" must be a z.object() of the model\'s fields, without a transform or a preprocess around it',
    ],
    [
      "a block's rule with a preprocess around its object",
      (config) => {
        config.blocks![0].serverValidation = z.preprocess(
          (values) => values,
          z.object({ title: z.string().nullable() })
        ) as never
      },
      'block "card_grid": "serverValidation" must be a z.object() of the model\'s fields, without a transform or a preprocess around it',
    ],
    [
      "a model's rule naming a key that is no field",
      (config) => {
        config.collections[0].serverValidation = z.object({
          titel: z.string().nullable(),
        })
      },
      'collection "post": "serverValidation" names "titel", which is no field of the model',
    ],
    [
      "a block's rule naming a key that is no field",
      (config) => {
        config.blocks![1].serverPublishValidation = z.object({
          caption: z.string().nullable(),
        })
      },
      'block "image_text": "serverPublishValidation" names "caption", which is no field of the model',
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildTestConfig()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })
})

describe("prepareRegistry, on the columns the plugin writes", () => {
  it("accepts a model holding them all", () => {
    expect(
      findRegistryError(buildConfigWithModel(defineDocumentModel("test_doc")))
    ).toBe("")
  })

  it("builds a slug with normalizeSlug unless the field brings its own transform", () => {
    const formatCustomSlug = (text: string) => `custom-${text.length}`
    const config = buildTestConfig()

    expect(prepareRegistry(config).collections.post.slugTransforms).toEqual({
      slug: normalizeSlug,
    })

    config.collections[0].fields!.slug = {
      type: FieldType.SLUG,
      label: "Slug",
      from: "title",
      serverTransform: formatCustomSlug,
    }

    expect(prepareRegistry(config).collections.post.slugTransforms.slug).toBe(
      formatCustomSlug
    )
  })

  it("records a model's rules beside its fields' schemas", () => {
    const config = buildTestConfig()
    const save = z.object({ title: z.string().nullable() })
    const publish = z.looseObject({})
    config.collections[0].serverValidation = save
    config.blocks![1].serverPublishValidation = publish

    const { collections, blocks } = prepareRegistry(config)

    expect(collections.post.schemas.model).toEqual({
      save,
      publish: undefined,
    })
    expect(blocks.image_text.schemas.model).toEqual({
      save: undefined,
      publish,
    })
  })

  it("accepts a model's rule with a name of its own", () => {
    const config = buildTestConfig()
    config.collections[0].serverValidation = z
      .object({ title: z.string().nullable() })
      .refine(() => true)
      .meta({ id: "PostRule" })

    expect(findRegistryError(config)).toBe("")
  })

  it("records each field's validation schema apart from the fields", () => {
    const { post } = prepareRegistry(buildTestConfig()).collections

    expect(post.schemas.fields.title.save?.safeParse("ab").success).toBe(false)
    expect(post.schemas.fields.title.publish?.safeParse(null).success).toBe(
      false
    )
    expect(post.fields.find(({ name }) => name === "title")).not.toHaveProperty(
      "schemas"
    )
  })

  it.each([
    ["reading_time", z.number().int().min(1)],
    ["keywords", z.array(z.string()).max(3)],
    ["slug", z.string().max(60)],
    ["title", z.string().max(70).nullish()],
    ["featured", z.boolean()],
    ["published_on", z.iso.datetime()],
    ["layout", z.enum(["standard", "wide"])],
    ["cover", z.string()],
    ["gallery", z.array(z.string()).min(1)],
    ["reading_time", z.number().nullable()],
  ])("accepts a validation describing the type of %s", (name, validation) => {
    const config = buildTestConfig()
    config.collections[0].fields![name] = {
      ...config.collections[0].fields![name],
      serverValidation: validation,
    } as never

    expect(findRegistryError(config)).toBe("")
  })

  it("records the id prefix and the unique columns", () => {
    const { post } = prepareRegistry(buildTestConfig()).collections

    expect(post.idPrefix).toBe("tpost")
    expect(post.uniqueColumns).toEqual(["slug"])
  })

  it("refuses a component node owning a unique field", () => {
    const config = buildConfigWithModel(
      defineDocumentModel("test_unique_doc", {
        columns: {
          code: model.text().unique().nullable(),
          note: model.text().nullable(),
        },
      })
    )
    config.collections[0].fields = {
      code: { type: FieldType.TEXT, label: "Code" },
      note: { type: FieldType.TEXT, label: "Note" },
    }
    config.collections[0].admin = {
      sections: [
        {
          key: "main",
          label: "Main",
          fields: [
            {
              type: LayoutNodeType.COMPONENT,
              component: "pair",
              fields: ["code", "note"],
            },
          ],
        },
      ],
    }

    expect(findRegistryError(config)).toContain(
      'admin section "Main": a component node cannot own the unique field "code", as the CMS checks its value as the editor types'
    )
  })

  it.each([
    "mostra_status",
    "mostra_published_at",
    "mostra_created_by",
    "mostra_updated_by",
  ])("refuses a model without %s", (name) => {
    const documentModel = defineDocumentModel("test_doc", {
      columns: { [name]: model.number().nullable() },
    })

    expect(findRegistryError(buildConfigWithModel(documentModel))).toContain(
      `needs a "${name}"`
    )
  })

  it("refuses a status with other choices", () => {
    const documentModel = defineDocumentModel("test_doc", {
      columns: {
        mostra_status: model.enum(["draft", "live"]).default("draft"),
      },
    })

    expect(findRegistryError(buildConfigWithModel(documentModel))).toContain(
      '"mostra_status" must be an enum of draft and published'
    )
  })

  it("refuses a metadata column that is not json", () => {
    const documentModel = defineDocumentModel("test_doc", {
      columns: { metadata: model.text().nullable() },
    })

    expect(findRegistryError(buildConfigWithModel(documentModel))).toContain(
      '"metadata" must be a json column'
    )
  })

  it("refuses an id without a prefix", () => {
    const documentModel = defineDocumentModel("test_doc", { prefix: "" })

    expect(findRegistryError(buildConfigWithModel(documentModel))).toContain(
      'collection "post": the id of TestDoc needs a prefix'
    )
  })

  it("refuses a table under the prefix of Mostra's packages", () => {
    expect(
      findRegistryError(buildConfigWithModel(defineDocumentModel("mostra_doc")))
    ).toContain('collection "post": the table "mostra_doc" of MostraDoc')
  })

  it("refuses a column under the prefix of Mostra's packages", () => {
    const documentModel = defineDocumentModel("test_doc", {
      columns: { mostra_rank: model.number().nullable() },
    })

    expect(findRegistryError(buildConfigWithModel(documentModel))).toContain(
      'collection "post": "mostra_rank" of TestDoc starts with "mostra_"'
    )
  })
})

/**
 * Defines a document, an area model and a block type tied to each other, for configs a test breaks
 * in one relation.
 *
 * @param options - What to break: the document's or the area's cascade, the owner's nullability, the
 * check, the block's id prefix, or the area model's `mostra_name` and `mostra_parent_id`.
 * @returns The three models.
 */
const defineKitModels = ({
  cascadeAreas = true,
  cascadeBlocks = true,
  nullableOwner = true,
  check = "num_nonnulls(kit_id) = 1",
  blockPrefix = "tkblk",
  areaName = true,
  areaParent = true,
}: {
  cascadeAreas?: boolean
  cascadeBlocks?: boolean
  nullableOwner?: boolean
  check?: string
  blockPrefix?: string
  areaName?: boolean
  areaParent?: boolean
} = {}) => {
  // The model's columns are typed loosely, so its relation names are unknown to `cascades`.
  const Kit = defineDocumentModel("test_kit", {
    prefix: "tkit",
    columns: {
      mostra_areas: model.hasMany(() => KitArea, { mappedBy: "kit" }),
    },
  }).cascades({ delete: (cascadeAreas ? ["mostra_areas"] : []) as never[] })
  const owner = model.belongsTo(() => Kit, { mappedBy: "mostra_areas" })
  const KitArea = model
    .define("test_kit_area", {
      id: model.id({ prefix: "tkarea" }).primaryKey(),
      ...(areaName ? { mostra_name: model.text() } : {}),
      ...(areaParent ? { mostra_parent_id: model.text().nullable() } : {}),
      kit: nullableOwner ? owner.nullable() : owner,
      blocks: model.hasMany(() => KitBlock, { mappedBy: "mostra_area" }),
    })
    .cascades({ delete: cascadeBlocks ? ["blocks"] : [] })
    .checks([{ name: "CHK_kit_owner", expression: check }])
  const KitBlock = model.define("test_kit_block", {
    id: model.id({ prefix: blockPrefix }).primaryKey(),
    body: model.text().nullable(),
    mostra_area: model.belongsTo(() => KitArea, { mappedBy: "blocks" }),
    mostra_rank: model.number().default(0),
  })

  return { Kit, KitArea, KitBlock }
}

/**
 * Builds a config over the kit models: one collection with one area of one block type.
 *
 * @param models - The models from `defineKitModels`.
 * @returns The config.
 */
const buildKitConfig = ({
  Kit,
  KitBlock,
}: ReturnType<typeof defineKitModels>): Config => ({
  module: "testContent",
  collections: [
    {
      slug: "kit",
      model: Kit,
      labels: { singular: "Kit", plural: "Kits" },
      admin: buildOneSectionAdmin([], ["content"]),
      areas: { content: { label: "Content", blocks: ["kit_block"] } },
    },
  ],
  blocks: [
    {
      slug: "kit_block",
      model: KitBlock,
      labels: { singular: "Kit block", plural: "Kit blocks" },
    },
  ],
})

describe("prepareRegistry, on blocks and areas", () => {
  it("finds the area model through the relations, and records each block type with its relation", () => {
    const registry = prepareRegistry(buildTestConfig())

    expect(registry.areaModel).toEqual({ key: "TestArea", idPrefix: "tarea" })
    expect(registry.blocks.card_grid).toMatchObject({
      key: "TestCardGrid",
      slug: "card_grid",
      idPrefix: "tcgrid",
      relation: "card_grids",
    })
    expect(registry.blocks.image_text).toMatchObject({
      key: "TestImageText",
      relation: "image_texts",
    })
  })

  it("records a block's areas, a type allowed inside itself included", () => {
    const { card_grid: cardGrid, image_text: imageText } =
      prepareRegistry(buildTestConfig()).blocks

    expect(cardGrid.areas).toEqual([
      { name: "items", label: "Items", blocks: ["card", "card_grid"] },
    ])
    expect(imageText.areas).toEqual([])
  })

  it("records maxDepth, 4 when left out", () => {
    const config = buildTestConfig()

    expect(prepareRegistry(config).maxDepth).toBe(4)

    config.maxDepth = 2

    expect(prepareRegistry(config).maxDepth).toBe(2)
  })

  it("leaves rank and the area out of a block's fields", () => {
    const names = prepareRegistry(
      buildTestConfig()
    ).blocks.card_grid.fields.map(({ name }) => name)

    expect(names).toEqual(["title"])
  })

  it("records a collection's areas and how its documents reach them", () => {
    const { post } = prepareRegistry(buildTestConfig()).collections

    expect(post.areas).toEqual([
      {
        name: "sections",
        label: "Sections",
        blocks: ["card_grid", "image_text"],
      },
    ])
    expect(post.areaLink).toEqual({ ownerColumn: "post_id" })
  })

  it("leaves a collection without areas without an area link", () => {
    const config = buildConfigWithModel(defineDocumentModel("test_doc"))

    expect(prepareRegistry(config).collections.post).toMatchObject({
      areas: [],
      areaLink: undefined,
    })
  })

  it("needs no area model for a config without areas or blocks", () => {
    const config = buildConfigWithModel(defineDocumentModel("test_doc"))
    delete config.blocks

    expect(prepareRegistry(config)).toMatchObject({
      areaModel: undefined,
      blocks: {},
    })
  })

  it("accepts a section that lays out an area and no field", () => {
    const config = buildTestConfig()
    config.collections[0].admin = {
      sections: [
        {
          key: "card_grids",
          label: "Card grids",
          fields: [],
          areas: ["sections"],
        },
        {
          key: "rest",
          label: "Rest",
          fields: Object.keys(config.collections[0].fields!),
        },
      ],
    }

    expect(prepareRegistry(config).collections.post.admin.sections[0]).toEqual({
      key: "card_grids",
      label: "Card grids",
      fields: [],
      areas: ["sections"],
      position: ColumnPosition.MAIN,
      edit: EditMode.PAGE,
      sharesPage: false,
    })
  })

  it("records a block's validation and slug function, as a collection's", () => {
    const config = buildTestConfig()
    const validation = z.string().min(2)
    const card = config.blocks!.find(({ slug }) => slug === "card")!
    // `block_type`, as the card's title is translatable and a slug never is.
    card.fields = {
      block_type: {
        type: FieldType.SLUG,
        label: "Slug",
        from: "block_type",
        serverValidation: validation,
      },
    }

    const { card: preparedCard } = prepareRegistry(config).blocks

    expect(preparedCard.schemas).toEqual({
      fields: { block_type: { save: validation, publish: undefined } },
      model: { save: undefined, publish: undefined },
    })
    expect(preparedCard.slugTransforms).toEqual({ block_type: normalizeSlug })
  })

  it("records a block section's group as the config writes it", () => {
    const config = buildTestConfig()
    const fields: LayoutItemConfig[] = [
      { type: LayoutNodeType.GROUP, label: "Image", fields: ["image", "body"] },
    ]
    config.blocks![1].admin = { sections: [{ label: "Media", fields }] }

    expect(prepareRegistry(config).blocks.image_text.admin.sections).toEqual([
      { label: "Media", fields },
    ])
  })

  it("records a block's sections as the config lists them", () => {
    const config = buildTestConfig()
    config.blocks![0].admin = {
      sections: [{ label: "Text", fields: ["title"] }],
    }

    expect(prepareRegistry(config).blocks.card_grid.admin.sections).toEqual([
      { label: "Text", fields: ["title"] },
    ])
  })

  it("accepts a kit whose models are tied as the plugin expects", () => {
    expect(findRegistryError(buildKitConfig(defineKitModels()))).toBe("")
  })

  it.each<[string, (config: Config) => void, string]>([
    [
      "a block whose area relation points at another model",
      (config) => {
        config.blocks![1].model = defineKitModels().KitBlock
      },
      'area: the "mostra_areas" and "mostra_area" relations point at more than one model: TestArea, TestKitArea',
    ],
    [
      "a block slug that is not snake_case",
      (config) => {
        config.blocks![1].slug = "Call-Out"
      },
      'block "Call-Out": not snake_case, or repeated',
    ],
    [
      "a block model that is not a DML model",
      (config) => {
        config.blocks![1].model = {} as never
      },
      'block "image_text": "model" is not a DML model',
    ],
    [
      "a block without a rank column",
      (config) => {
        config.blocks![1].model = defineDocumentModel("test_loose", {
          prefix: "tloose",
          columns: {
            mostra_area: model.belongsTo(() => TestArea, {
              mappedBy: "loose",
            }),
          },
        })
      },
      'block "image_text": needs a "mostra_rank" number column',
    ],
    [
      "a block without an area relation",
      (config) => {
        config.blocks![1].model = defineDocumentModel("test_loose", {
          prefix: "tloose",
        })
      },
      'block "image_text": needs a "mostra_area" belongsTo to the area model',
    ],
    [
      "a block the area model has no hasMany to",
      (config) => {
        config.blocks![1].model = model.define("test_loose", {
          id: model.id({ prefix: "tloose" }).primaryKey(),
          body: model.text().nullable(),
          image: model.text().nullable(),
          mostra_rank: model.number().default(0),
          mostra_area: model.belongsTo(() => TestArea, {
            mappedBy: "loose" as never,
          }),
        }) as never
      },
      "area: TestArea needs a hasMany to TestLoose",
    ],
    [
      "a block slug field on a column that is not text",
      (config) => {
        config.blocks![0].fields = {
          mostra_rank: { type: FieldType.SLUG, label: "Slug", from: "title" },
        }
      },
      'block "card_grid": slug "mostra_rank" needs a text column',
    ],
    [
      "a block slug built from a column that is not text",
      (config) => {
        config.blocks![0].fields = {
          title: { type: FieldType.SLUG, label: "Slug", from: "mostra_rank" },
        }
      },
      'block "card_grid": slug "title" is built from "mostra_rank", which is not a text column',
    ],
    [
      "a block field validation of another type",
      (config) => {
        config.blocks![0].fields = {
          title: {
            type: FieldType.TEXT,
            label: "Title",
            serverValidation: z.number(),
          },
        }
      },
      'block "card_grid": "title" is a text field, so its "serverValidation" must describe a string',
    ],
    [
      "a block section naming a field the block does not have",
      (config) => {
        config.blocks![0].admin = {
          sections: [{ label: "Text", fields: ["nope"] }],
        }
      },
      'block "card_grid": admin section "Text" names "nope", which is not an editable field',
    ],
    [
      "a block section placed in a column",
      (config) => {
        config.blocks![0].admin = {
          sections: [
            { label: "Text", fields: ["title"], position: ColumnPosition.SIDE },
          ] as unknown as LayoutBlockSectionConfig[],
        }
      },
      'block "card_grid": admin section "Text" of a block takes no position or areas',
    ],
    [
      "a block section laying out an area",
      (config) => {
        config.blocks![0].admin = {
          sections: [
            { label: "Text", fields: ["title"], areas: ["sections"] },
          ] as unknown as LayoutBlockSectionConfig[],
        }
      },
      'block "card_grid": admin section "Text" of a block takes no position or areas',
    ],
    [
      "an area allowing a block that is not configured",
      (config) => {
        config.collections[0].areas!.sections.blocks.push("nope")
      },
      'collection "post": area "sections" allows "nope", which is not a configured block',
    ],
    [
      "an area's minRows of 0",
      (config) => {
        config.collections[0].areas!.sections.minRows = 0
      },
      'collection "post": area "sections" takes minRows as a positive whole number',
    ],
    [
      "an area's negative minRows",
      (config) => {
        config.collections[0].areas!.sections.minRows = -1
      },
      'collection "post": area "sections" takes minRows as a positive whole number',
    ],
    [
      "an area's minRows that is not whole",
      (config) => {
        config.collections[0].areas!.sections.minRows = 1.5
      },
      'collection "post": area "sections" takes minRows as a positive whole number',
    ],
    [
      "an area's maxRows of 0",
      (config) => {
        config.collections[0].areas!.sections.maxRows = 0
      },
      'collection "post": area "sections" takes maxRows as a positive whole number',
    ],
    [
      "an area's minRows over its maxRows",
      (config) => {
        config.collections[0].areas!.sections.minRows = 3
        config.collections[0].areas!.sections.maxRows = 2
      },
      'collection "post": area "sections" takes a minRows no larger than its maxRows',
    ],
    [
      "an area under the prefix of Mostra's packages",
      (config) => {
        config.collections[0].areas = {
          mostra_areas: { label: "Areas", blocks: ["card_grid"] },
        }
      },
      'collection "post": area "mostra_areas" starts with "mostra_"',
    ],
    [
      "an area with the name of a column",
      (config) => {
        config.collections[0].areas = {
          title: { label: "Title", blocks: ["card_grid"] },
        }
      },
      'collection "post": area "title" has the name of a column',
    ],
    [
      "a collection with areas and no areas relation",
      (config) => {
        config.collections.push({
          slug: "article",
          model: defineDocumentModel("test_article", { prefix: "tart" }),
          labels: { singular: "Article", plural: "Articles" },
          admin: buildOneSectionAdmin([], ["sections"]),
          areas: { sections: { label: "Sections", blocks: ["card_grid"] } },
        })
      },
      'collection "article": needs a "mostra_areas" hasMany to the area model',
    ],
    [
      "a collection with areas the area model has no belongsTo to",
      (config) => {
        config.collections.push({
          slug: "article",
          model: defineDocumentModel("test_article", {
            prefix: "tart",
            columns: {
              mostra_areas: model.hasMany(() => TestArea, {
                mappedBy: "article",
              }),
            },
          }).cascades({ delete: ["mostra_areas"] as never[] }),
          labels: { singular: "Article", plural: "Articles" },
          admin: buildOneSectionAdmin([], ["sections"]),
          areas: { sections: { label: "Sections", blocks: ["card_grid"] } },
        })
      },
      "area: TestArea needs a belongsTo to TestArticle",
    ],
    [
      "a section naming an area the collection does not have",
      (config) => {
        config.collections[0].admin = {
          sections: [
            { key: "more", label: "More", fields: [], areas: ["nope"] },
          ],
        }
      },
      'collection "post": admin section "More" names "nope", which is not an area',
    ],
    [
      "an area in two sections",
      (config) => {
        config.collections[0].admin = {
          sections: [
            {
              key: "card_grids",
              label: "Card grids",
              fields: [],
              areas: ["sections"],
            },
            { key: "more", label: "More", fields: [], areas: ["sections"] },
          ],
        }
      },
      'collection "post": area "sections" is in more than one admin section',
    ],
    [
      "a section without fields or areas",
      (config) => {
        config.collections[0].admin = {
          sections: [{ key: "empty", label: "Empty", fields: [], areas: [] }],
        }
      },
      'collection "post": admin section "Empty" lists no fields or areas',
    ],
    [
      "a block area allowing a block that is not configured",
      (config) => {
        config.blocks![0].areas!.items.blocks.push("nope")
      },
      'block "card_grid": area "items" allows "nope", which is not a configured block',
    ],
    [
      "a block area's maxRows that is not whole",
      (config) => {
        config.blocks![0].areas!.items.maxRows = 2.5
      },
      'block "card_grid": area "items" takes maxRows as a positive whole number',
    ],
    [
      "a block area with the name of a column",
      (config) => {
        config.blocks![0].areas = {
          title: { label: "Title", blocks: ["card"] },
        }
      },
      'block "card_grid": area "title" has the name of a column',
    ],
    [
      "a block area under the prefix of Mostra's packages",
      (config) => {
        config.blocks![0].areas = {
          mostra_items: { label: "Items", blocks: ["card"] },
        }
      },
      'block "card_grid": area "mostra_items" starts with "mostra_"',
    ],
    [
      "a block that declares its areas under the old key",
      (config) => {
        Object.assign(config.blocks![0], { repeaters: {} })
      },
      'block "card_grid": "repeaters" is now "areas"',
    ],
    [
      "a maxDepth of 0",
      (config) => {
        config.maxDepth = 0
      },
      "maxDepth: needs a positive whole number",
    ],
    [
      "a maxDepth that is not whole",
      (config) => {
        config.maxDepth = 1.5
      },
      "maxDepth: needs a positive whole number",
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildTestConfig()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })

  it("takes an area whose minRows equals its maxRows", () => {
    const config = buildTestConfig()
    config.collections[0].areas!.sections.minRows = 2
    config.collections[0].areas!.sections.maxRows = 2

    expect(() => prepareRegistry(config)).not.toThrow()
  })

  it.each<[string, Parameters<typeof defineKitModels>[0], string]>([
    [
      "a collection that does not cascade to its areas",
      { cascadeAreas: false },
      'collection "kit": must cascade its delete to "mostra_areas"',
    ],
    [
      "an area model that does not cascade to a block type",
      { cascadeBlocks: false },
      'area: TestKitArea must cascade its delete to "blocks"',
    ],
    [
      "an owner belongsTo that is not nullable",
      { nullableOwner: false },
      'area: the belongsTo "kit" of TestKitArea must be nullable',
    ],
    [
      "a check that does not name the owner column",
      { check: "num_nonnulls(kitten_id) = 1" },
      'area: a check of TestKitArea must name its owner column "kit_id"',
    ],
    [
      "an area model without a name column",
      { areaName: false },
      'area: needs a "mostra_name" text column',
    ],
    [
      "an area model without a mostra_parent_id column",
      { areaParent: false },
      'area: needs a nullable "mostra_parent_id" text column',
    ],
    [
      "a block without an id prefix",
      { blockPrefix: "" },
      'block "kit_block": the id of TestKitBlock needs a prefix',
    ],
    [
      "a block id prefix used by the collection",
      { blockPrefix: "tkit" },
      'block "kit_block": id prefix "tkit" is already used by collection "kit"',
    ],
  ])("refuses %s", (_name, options, expected) => {
    expect(
      findRegistryError(buildKitConfig(defineKitModels(options)))
    ).toContain(expected)
  })
})

/**
 * Drops the test post's media section, which holds only its cover and gallery, for a test that
 * removes those fields.
 *
 * @param config - The config, changed in place.
 */
const removeMediaSection = (config: Config): void => {
  config.collections[0].admin.sections =
    config.collections[0].admin.sections.filter(({ key }) => key !== "media")
}

/**
 * Leaves the pages and the product settings out of the test config, with the blocks only their areas
 * take, for a test that needs the post's media and the image with text's to be the only ones.
 *
 * @param config - The config, changed in place.
 */
const removePages = (config: Config): void => {
  config.collections = config.collections.filter(
    ({ slug }) => !["page", "product_page", "product_settings"].includes(slug)
  )
  config.blocks = config.blocks!.filter(
    ({ slug }) => !["hero", "text", "accordion_item"].includes(slug)
  )
}

describe("prepareRegistry, on media", () => {
  /**
   * Gives a field of the post new settings.
   *
   * @param config - The config to change.
   * @param name - The field's name.
   * @param settings - The settings to add or replace.
   */
  const setPostField = (
    config: Config,
    name: string,
    settings: Record<string, unknown>
  ) => {
    const fields = config.collections[0].fields!
    fields[name] = { ...fields[name], ...settings } as never
  }

  it("records the provider and what its fields may store", () => {
    const { media } = prepareRegistry(buildTestConfig())

    expect(media).toMatchObject({
      resolve: FileMediaProvider,
      options: {},
      identifier: "file",
      stores: ["id"],
    })
  })

  it("describes a media field with its settings, JPG, PNG and WebP its picker's types by default", () => {
    const { fields } = prepareRegistry(buildTestConfig()).collections.post
    const findField = (name: string) =>
      fields.find((each) => each.name === name)

    expect(findField("cover")).toMatchObject({
      kind: FieldType.MEDIA,
      stores: "id",
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
      multiple: false,
      max: undefined,
    })
    expect(findField("gallery")).toMatchObject({
      kind: FieldType.MEDIA,
      stores: "id",
      mimeTypes: ["image/png", "application/pdf"],
      multiple: true,
      max: 3,
    })
  })

  it("takes a wildcard among a media field's types", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.MEDIA,
      label: "Cover",
      stores: MediaReference.ID,
      admin: { mimeTypes: ["image/*"] },
    }

    const { fields } = prepareRegistry(config).collections.post

    expect(fields.find(({ name }) => name === "cover")?.mimeTypes).toEqual([
      "image/*",
    ])
  })

  it.each<[string, Record<string, unknown>, string]>([
    [
      "accept, which admin.mimeTypes replaced",
      { accept: ["image/png"] },
      'media "cover" takes no "accept": its picker\'s types are admin.mimeTypes',
    ],
    [
      "an empty list of types",
      { admin: { mimeTypes: [] } },
      'media "cover" takes admin.mimeTypes as a list of MIME types',
    ],
    [
      "a type that is no MIME type",
      { admin: { mimeTypes: ["png"] } },
      'media "cover" takes admin.mimeTypes as a list of MIME types',
    ],
  ])("refuses a media field with %s", (_label, settings, message) => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.MEDIA,
      label: "Cover",
      stores: "id",
      ...settings,
    } as never

    expect(() => prepareRegistry(config)).toThrow(message)
  })

  it("needs no provider for a config without media fields", () => {
    const config = buildTestConfig()
    delete config.media
    removePages(config)
    delete config.collections[0].fields!.cover
    delete config.collections[0].fields!.gallery
    removeMediaSection(config)
    delete config.blocks![1].fields!.image

    expect(findRegistryError(config)).toBe("")
  })

  it.each<[string, (config: Config) => void, string]>([
    [
      "a media field in a config without a provider",
      (config) => {
        delete config.media
      },
      'collection "post": media "cover" needs media.provider in the config',
    ],
    [
      "a block's media field in a config without a provider",
      (config) => {
        delete config.media
        removePages(config)
        delete config.collections[0].fields!.cover
        delete config.collections[0].fields!.gallery
        removeMediaSection(config)
      },
      'block "image_text": media "image" needs media.provider in the config',
    ],
    [
      "a resolve that is not a provider class",
      (config) => {
        config.media = { provider: { resolve: {} as never } }
      },
      "media.provider: resolve must be a class extending AbstractMediaProvider",
    ],
    [
      "a provider without an identifier",
      (config) => {
        class NamelessProvider extends FileMediaProvider {
          static identifier = ""
        }
        config.media = { provider: { resolve: NamelessProvider } }
      },
      "media.provider: the provider needs a static identifier",
    ],
    [
      "a provider that stores nothing",
      (config) => {
        class StorelessProvider extends FileMediaProvider {
          static stores = []
        }
        config.media = { provider: { resolve: StorelessProvider } }
      },
      'media.provider: file needs static stores of "id", "url" or both',
    ],
    [
      "options its validateOptions refuses",
      (config) => {
        config.media = {
          provider: { resolve: FileMediaProvider, options: { maxFileSize: 0 } },
        }
      },
      'media.provider: file media provider: "maxFileSize" must be a positive number of bytes',
    ],
    [
      "a field without stores",
      (config) => {
        setPostField(config, "cover", { stores: undefined })
      },
      'media "cover" needs stores: "id" or "url"',
    ],
    [
      "a field storing what the provider cannot read",
      (config) => {
        setPostField(config, "cover", { stores: "url" })
      },
      'media "cover" stores "url", but the media provider "file" stores only "id"',
    ],
    [
      "several files on a text column",
      (config) => {
        setPostField(config, "cover", { multiple: true })
      },
      'media "cover" holds several files only on an array column',
    ],
    [
      "one file on an array column",
      (config) => {
        setPostField(config, "gallery", { multiple: false, max: undefined })
      },
      'media "gallery" holds several files only on an array column',
    ],
    [
      "max without multiple",
      (config) => {
        setPostField(config, "cover", { max: 2 })
      },
      'media "cover" takes max as a positive whole number, only with multiple: true',
    ],
    [
      "a max that is not a positive whole number",
      (config) => {
        setPostField(config, "gallery", { max: 0 })
      },
      'media "gallery" takes max as a positive whole number, only with multiple: true',
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildTestConfig()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })
})

describe("prepareRegistry, on links", () => {
  /**
   * Builds the test config with the post's cover, a text column, as a `url` field.
   *
   * @param linkPolicy - The field's own links.
   * @returns The config.
   */
  const buildLinkConfig = (linkPolicy?: Record<string, unknown>): Config => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.URL,
      label: "Link",
      ...(linkPolicy && { linkPolicy }),
    }

    return config
  }

  /**
   * Reads the resolved links of the post's `url` field.
   *
   * @param config - The config.
   * @returns The links.
   */
  const findLinkPolicy = (config: Config) =>
    prepareRegistry(config).collections.post.fields.find(
      ({ name }) => name === "cover"
    )?.linkPolicy

  it("gives a url field the default links, then the config's, then its own over them", () => {
    expect(findLinkPolicy(buildLinkConfig())).toEqual({
      protocols: ["http", "https", "mailto", "tel"],
      relative: true,
    })

    const withConfigLinks = buildLinkConfig()
    withConfigLinks.linkPolicy = { protocols: ["https"] }

    expect(findLinkPolicy(withConfigLinks)).toEqual({
      protocols: ["https"],
      relative: true,
    })

    const withOwnLinks = buildLinkConfig({ relative: false })
    withOwnLinks.linkPolicy = { protocols: ["https"] }

    expect(findLinkPolicy(withOwnLinks)).toEqual({
      protocols: ["https"],
      relative: false,
    })
  })

  it("gives no links to a field of a type other than url", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.RICHTEXT,
      label: "Body",
    }
    const registry = prepareRegistry(config)

    expect(
      registry.collections.post.fields.some(
        ({ kind, linkPolicy }) => kind !== "url" && linkPolicy
      )
    ).toBe(false)
  })

  it.each([
    [
      "a config's links with a scheme that runs code",
      (config: Config) => {
        config.linkPolicy = { protocols: ["https", "javascript"] }
      },
      'config: linkPolicy "javascript" can run code or embed content, so no link may use it',
    ],
    [
      "a field's links that allow no link",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.URL,
          label: "Link",
          linkPolicy: { protocols: [], relative: false },
        }
      },
      'collection "post": field "cover": linkPolicy allows no link: list a protocol or set relative to true',
    ],
    [
      "a field's links whose protocols are no list",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.URL,
          label: "Link",
          linkPolicy: { protocols: "https" as unknown as string[] },
        }
      },
      'collection "post": field "cover": linkPolicy takes "protocols" as a list and "relative" as true or false',
    ],
    [
      "a field's protocol that is not a scheme name",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.URL,
          label: "Link",
          linkPolicy: { protocols: ["https:"] },
        }
      },
      'linkPolicy "https:" is not a lowercase scheme name, such as "https"',
    ],
    [
      "a url field on a column that is not text",
      (config: Config) => {
        config.collections[0].fields!.gallery = {
          type: FieldType.URL,
          label: "Links",
        }
      },
      'field "gallery" of type "url" cannot sit on a array column',
    ],
    [
      "a slug built from a url field",
      (config: Config) => {
        config.collections[0].fields!.title = {
          type: FieldType.URL,
          label: "Link",
        }
      },
      'slug "slug" is built from "title", a url field, whose links make no slug',
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildTestConfig()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })
})

describe("prepareRegistry, on rich text", () => {
  /**
   * Builds the test config with the post's cover, a text column, as a `richtext` field.
   *
   * @param overrides - The field's own keys.
   * @returns The config.
   */
  const buildRichTextConfig = (
    overrides: Record<string, unknown> = {}
  ): Config => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.RICHTEXT,
      label: "Body",
      ...overrides,
    }

    return config
  }

  /**
   * Reads the resolved post's `richtext` field.
   *
   * @param config - The config.
   * @returns The field.
   */
  const findCoverField = (config: Config) =>
    prepareRegistry(config).collections.post.fields.find(
      ({ name }) => name === "cover"
    )

  /** The built-in features, resolved over the default link policy. */
  const DEFAULT_FEATURES = [
    { key: "bold", props: {} },
    { key: "italic", props: {} },
    { key: "underline", props: {} },
    { key: "strikethrough", props: {} },
    { key: "inlineCode", props: {} },
    { key: "subscript", props: {} },
    { key: "superscript", props: {} },
    { key: "heading", props: { enabledHeadingSizes: ["h2", "h3", "h4"] } },
    { key: "unorderedList", props: {} },
    { key: "orderedList", props: {} },
    { key: "blockquote", props: {} },
    {
      key: "link",
      props: {
        linkPolicy: {
          protocols: ["http", "https", "mailto", "tel"],
          relative: true,
        },
      },
    },
    { key: "markdownShortcuts", props: {} },
    { key: "fullScreen", props: {} },
    { key: "dragHandle", props: {} },
  ]

  it("gives a richtext field the built-in features, headings h2 to h4 and the default links", () => {
    const field = findCoverField(buildRichTextConfig())

    expect(field).toMatchObject({
      kind: FieldType.RICHTEXT,
      features: DEFAULT_FEATURES,
    })
    expect(field).not.toHaveProperty("headings")
    expect(field).not.toHaveProperty("linkPolicy")
  })

  it("gives it the config's features, which its own list replaces whole", () => {
    const withConfig = buildRichTextConfig()
    withConfig.richText = {
      features: [
        BoldFeature(),
        LinkFeature({ linkPolicy: { relative: false } }),
      ],
    }

    expect(findCoverField(withConfig)?.features).toEqual([
      { key: "bold", props: {} },
      {
        key: "link",
        props: {
          linkPolicy: {
            protocols: ["http", "https", "mailto", "tel"],
            relative: false,
          },
        },
      },
    ])

    const withOwn = buildRichTextConfig({ features: [ItalicFeature()] })
    withOwn.richText = { features: [BoldFeature()] }

    expect(findCoverField(withOwn)?.features).toEqual([
      { key: "italic", props: {} },
    ])
  })

  it("resolves a link feature's policy over the default one, leaving the config's to url fields", () => {
    const config = buildRichTextConfig({
      features: [LinkFeature({ linkPolicy: { protocols: ["https"] } })],
    })
    config.linkPolicy = { protocols: ["mailto"], relative: false }

    expect(findCoverField(config)?.features).toEqual([
      {
        key: "link",
        props: { linkPolicy: { protocols: ["https"], relative: true } },
      },
    ])

    const withoutOwn = buildRichTextConfig()
    withoutOwn.linkPolicy = { protocols: ["mailto"], relative: false }

    expect(findCoverField(withoutOwn)?.features).toEqual(DEFAULT_FEATURES)
  })

  it("gives the config's features function the built-in features", () => {
    const config = buildRichTextConfig()
    config.richText = {
      features: ({ defaultFeatures }) =>
        defaultFeatures.filter((feature) => feature.key !== "link"),
    }

    expect(findCoverField(config)?.features).toEqual(
      DEFAULT_FEATURES.filter((feature) => feature.key !== "link")
    )
  })

  it("runs a field's features function once, with a copy of the config's features", () => {
    const features = jest.fn(
      ({
        defaultFeatures,
        rootFeatures,
      }: {
        defaultFeatures: ResolvedRichTextFeature[]
        rootFeatures: ResolvedRichTextFeature[]
      }) => {
        rootFeatures.push(ItalicFeature() as ResolvedRichTextFeature)

        return rootFeatures.filter((feature) => feature.key !== "heading")
      }
    )
    const config = buildRichTextConfig({ features })
    config.richText = {
      features: [
        HeadingFeature({ enabledHeadingSizes: ["h2"] }),
        BoldFeature(),
      ],
    }

    const fields = prepareRegistry(config).collections.post.fields

    expect(fields.find(({ name }) => name === "cover")?.features).toEqual([
      { key: "bold", props: {} },
      { key: "italic", props: {} },
    ])
    expect(features).toHaveBeenCalledTimes(1)
    // The body sets no features, so it takes the config's, which the function's push left alone.
    expect(fields.find(({ name }) => name === "body")?.features).toEqual([
      { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
      { key: "bold", props: {} },
    ])
  })

  it("keeps the last of two features with one key, at its own position", () => {
    const config = buildRichTextConfig({
      features: ({ rootFeatures }: { rootFeatures: RichTextFeature[] }) => [
        ...rootFeatures,
        HeadingFeature({ enabledHeadingSizes: ["h3"] }),
      ],
    })

    expect(
      findCoverField(config)?.features?.map((feature) => feature.key)
    ).toEqual([
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "inlineCode",
      "subscript",
      "superscript",
      "unorderedList",
      "orderedList",
      "blockquote",
      "link",
      "markdownShortcuts",
      "fullScreen",
      "dragHandle",
      "heading",
    ])
    expect(
      findCoverField(config)?.features?.find(
        (feature) => feature.key === "heading"
      )
    ).toEqual({ key: "heading", props: { enabledHeadingSizes: ["h3"] } })
  })

  it("gives a heading feature without sizes h1 to h6, and sorts the sizes it is given", () => {
    const all = buildRichTextConfig({ features: [HeadingFeature()] })
    const some = buildRichTextConfig({
      features: [HeadingFeature({ enabledHeadingSizes: ["h4", "h2", "h4"] })],
    })

    expect(findCoverField(all)?.features).toEqual([
      {
        key: "heading",
        props: { enabledHeadingSizes: ["h1", "h2", "h3", "h4", "h5", "h6"] },
      },
    ])
    expect(findCoverField(some)?.features).toEqual([
      { key: "heading", props: { enabledHeadingSizes: ["h2", "h4"] } },
    ])
  })

  it("takes the text format features from their factories", () => {
    const config = buildRichTextConfig({
      features: [
        UnderlineFeature(),
        StrikethroughFeature(),
        InlineCodeFeature(),
        SubscriptFeature(),
        SuperscriptFeature(),
      ],
    })

    expect(findCoverField(config)?.features).toEqual([
      { key: "underline", props: {} },
      { key: "strikethrough", props: {} },
      { key: "inlineCode", props: {} },
      { key: "subscript", props: {} },
      { key: "superscript", props: {} },
    ])
  })

  it("takes the editor features from their factories", () => {
    const config = buildRichTextConfig({
      features: [
        MarkdownShortcutsFeature(),
        FullScreenFeature(),
        DragHandleFeature(),
      ],
    })

    expect(findCoverField(config)?.features).toEqual([
      { key: "markdownShortcuts", props: {} },
      { key: "fullScreen", props: {} },
      { key: "dragHandle", props: {} },
    ])
  })

  it("takes a heading feature with no size, which offers no heading", () => {
    const config = buildRichTextConfig({
      features: [HeadingFeature({ enabledHeadingSizes: [] })],
    })

    expect(findCoverField(config)?.features).toEqual([
      { key: "heading", props: { enabledHeadingSizes: [] } },
    ])
  })

  it("accepts a schema describing an object, which a richtext field's value is", () => {
    const config = buildRichTextConfig({ serverValidation: z.looseObject({}) })

    expect(findRegistryError(config)).toBe("")
  })

  it.each([
    [
      "a config's feature that is not built in",
      (config: Config) => {
        config.richText = {
          features: [
            BoldFeature(),
            { key: "table" } as unknown as RichTextFeature,
          ],
        }
      },
      'config: richText: "features" must hold the plugin\'s features, such as BoldFeature(); their keys are bold, italic, underline, strikethrough, inlineCode, subscript, superscript, heading, unorderedList, orderedList, blockquote, horizontalRule, link, markdownShortcuts, fullScreen, dragHandle',
    ],
    [
      "features that are no list",
      (config: Config) => {
        config.richText = {
          features: BoldFeature() as unknown as RichTextFeature[],
        }
      },
      'config: richText: "features" must be a list of features, such as [BoldFeature(), LinkFeature()]',
    ],
    [
      "a word in place of a feature",
      (config: Config) => {
        config.richText = { features: ["bold" as unknown as RichTextFeature] }
      },
      'config: richText: "features" must hold the plugin\'s features',
    ],
    [
      "props that are not an object",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
          features: [{ key: "bold", props: [] as unknown as {} }],
        }
      },
      'collection "post": field "cover": the "bold" feature: its props must be an object',
    ],
    [
      "a field's heading level outside h1 to h6",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
          features: [HeadingFeature({ enabledHeadingSizes: ["h7" as "h1"] })],
        }
      },
      'collection "post": field "cover": the "heading" feature: "enabledHeadingSizes" must be a list of h1 to h6',
    ],
    [
      "a link feature's policy with javascript",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
          features: [
            LinkFeature({ linkPolicy: { protocols: ["https", "javascript"] } }),
          ],
        }
      },
      'collection "post": field "cover": the "link" feature: linkPolicy "javascript" can run code or embed content, so no link may use it',
    ],
    [
      "a features function that throws",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
          features: () => {
            throw new Error("boom")
          },
        }
      },
      'field "cover": the "features" function threw: boom',
    ],
    [
      "a features function that returns no list",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
          features: () => "bold" as unknown as [],
        }
      },
      'field "cover": "features" must be a list of',
    ],
    [
      "a schema of a richtext field describing a text",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
          serverPublishValidation: z.string(),
        }
      },
      '"cover" is a richtext field, so its "serverPublishValidation" must describe an object',
    ],
    [
      "a richtext field on a column that is not text",
      (config: Config) => {
        config.collections[0].fields!.gallery = {
          type: FieldType.RICHTEXT,
          label: "Body",
        }
      },
      'field "gallery" of type "richtext" cannot sit on a array column',
    ],
    [
      "a slug built from a richtext field",
      (config: Config) => {
        config.collections[0].fields!.title = {
          type: FieldType.RICHTEXT,
          label: "Title",
        }
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
        }
      },
      'slug "slug" is built from "title", a richtext field, whose document makes no slug',
    ],
    [
      "a richtext field as the table's title",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
        }
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          useAsTitle: "cover",
        }
      },
      'admin "useAsTitle" "cover" is a richtext field, whose document the table cannot show as text',
    ],
    [
      "a richtext field among the table's columns",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
        }
        config.collections[0].admin = {
          sections: config.collections[0].admin.sections,
          table: { columns: [{ field: "slug" }, { field: "cover" }] },
        }
      },
      'admin "table" column [1] "field" "cover" is a richtext field, whose document the table cannot show as text',
    ],
    [
      "a richtext field in a component node",
      (config: Config) => {
        config.collections[0].fields!.cover = {
          type: FieldType.RICHTEXT,
          label: "Body",
        }
        config.collections[0].admin = {
          sections: [
            {
              key: "main",
              label: "Main",
              fields: [
                {
                  type: LayoutNodeType.COMPONENT,
                  component: "box",
                  fields: ["cover"],
                },
              ],
            },
          ],
        }
      },
      'a component node cannot own the richtext field "cover"',
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildTestConfig()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })

  it("gives a field the translatable flag of its column", () => {
    const config = buildConfigWithModel(
      defineDocumentModel("test_translated_post", {
        columns: {
          title: model.text().translatable().nullable(),
          subtitle: model.text().nullable(),
        },
      })
    )
    config.collections[0].fields = {
      title: { type: FieldType.TEXT, label: "Title" },
      subtitle: { type: FieldType.TEXT, label: "Subtitle" },
    }
    config.collections[0].admin.sections = [
      { key: "post", label: "Post", fields: ["title", "subtitle"] },
    ]

    const fields = prepareRegistry(config).collections.post.fields.map(
      ({ name, translatable }) => [name, translatable]
    )

    expect(fields).toEqual([
      ["title", true],
      ["subtitle", false],
    ])
  })

  it.each([
    [
      "select",
      {
        type: FieldType.SELECT,
        label: "Layout",
        options: [{ value: "a", label: "A" }],
      },
    ],
    ["slug", { type: FieldType.SLUG, label: "Slug", from: "title" }],
  ])("refuses a %s field on a translatable column", (type, field) => {
    const config = buildConfigWithModel(
      defineDocumentModel("test_translated_key", {
        columns: { kind: model.text().translatable().nullable() },
      })
    )
    config.collections[0].fields = {
      title: { type: FieldType.TEXT, label: "Title" },
      kind: field as never,
    }

    expect(findRegistryError(config)).toContain(
      `field "kind" of type "${type}" cannot be stored in a translatable column. Only a text, textarea, richtext or url field can be translated`
    )
  })

  it.each(["text", "textarea", "richtext", "url"])(
    "takes a %s field on a translatable column",
    (type) => {
      const config = buildConfigWithModel(
        defineDocumentModel("test_translated_text", {
          columns: { body: model.text().translatable().nullable() },
        })
      )
      config.collections[0].fields = {
        title: { type: FieldType.TEXT, label: "Title" },
        body: { type: type as FieldType.TEXT, label: "Body" },
      }
      config.collections[0].admin.sections = [
        { key: "post", label: "Post", fields: ["title", "body"] },
      ]

      expect(findRegistryError(config)).toBe("")
    }
  )

  it("keeps the base language as Medusa spells it", () => {
    const config = buildTestConfig()
    config.localization = { defaultLocale: "en-us" }

    expect(prepareRegistry(config).defaultLocale).toBe("en-US")
  })

  it("names no base language for a config without translatable fields and the key", () => {
    const config = buildConfigWithoutTranslations()

    expect(prepareRegistry(config).defaultLocale).toBeNull()
  })

  it("takes a base language in a config without translatable fields", () => {
    const config = buildConfigWithoutTranslations()
    config.localization = { defaultLocale: "pl-PL" }

    expect(prepareRegistry(config).defaultLocale).toBe("pl-PL")
  })

  it("refuses a config with a translatable field of a collection and no base language", () => {
    const config = buildConfigWithoutTranslations()
    config.collections[0].model = defineDocumentModel("test_translated_doc", {
      columns: { title: model.text().translatable().nullable() },
    })

    expect(findRegistryError(config)).toContain(
      `localization.defaultLocale: the config has translatable fields, so it needs the base language of the documents, such as "en-US"`
    )
  })

  it("refuses a config with a translatable field of a block only and no base language", () => {
    const config = buildConfigWithModel(defineDocumentModel("test_doc"))
    delete config.localization
    config.collections = config.collections.filter(
      ({ slug }) => slug !== "post_tag"
    )
    config.admin!.routes = undefined

    expect(findRegistryError(config)).toContain(
      `localization.defaultLocale: the config has translatable fields, so it needs the base language of the documents, such as "en-US"`
    )
  })

  it("refuses a base language that is not one of Medusa's locales", () => {
    const config = buildTestConfig()
    config.localization = { defaultLocale: "en-PL" }

    expect(findRegistryError(config)).toContain(
      `localization.defaultLocale: "en-PL" is not one of Medusa's locales, such as "en-US". Settings > Store lists them`
    )
  })

  it("refuses a richtext field on a searchable column", () => {
    const config = buildConfigWithModel(
      defineDocumentModel("test_searchable_body", {
        columns: { body: model.text().searchable().nullable() },
      })
    )
    config.collections[0].fields = {
      body: { type: FieldType.RICHTEXT, label: "Body" },
    }

    expect(findRegistryError(config)).toContain(
      'richtext "body" cannot sit on a searchable column, as a search would match the JSON of its document'
    )
  })

  it("gives a richtext field the Markdown view only when its features hold it, never by default", () => {
    /**
     * Lists the keys of the post's `richtext` field's features.
     *
     * @param config - The config.
     * @returns The keys.
     */
    const listFeatureKeys = (config: Config) =>
      findCoverField(config)?.features?.map(({ key }) => key)

    expect(listFeatureKeys(buildRichTextConfig())).not.toContain("markdownView")
    expect(
      listFeatureKeys(
        buildRichTextConfig({
          features: ({
            defaultFeatures,
          }: {
            defaultFeatures: readonly RichTextFeature[]
          }) => [...defaultFeatures, MarkdownViewFeature()],
        })
      )
    ).toContain("markdownView")
  })
})

/**
 * Builds a text of the config that names a key of the config's namespace.
 *
 * @param key - The key.
 * @returns The text's function.
 */
const textOf =
  (key: string): ConfigText =>
  ({ t }) =>
    t(key)

/**
 * Builds a translation of the test namespace, as the registry keeps it.
 *
 * @param key - The key.
 * @returns The translation.
 */
const buildTranslation = (key: string) => ({
  type: "translation",
  key,
  ns: "cms-test",
})

describe("prepareRegistry, on the Admin's texts", () => {
  it("keeps the namespace of the config's texts, none when left out", () => {
    expect(prepareRegistry(buildTestConfig()).translationNs).toBe("cms-test")

    const config = buildTestConfig()
    delete config.admin
    config.collections[0].fields!.reading_time.label = "Reading time"
    config.collections[0].fields!.published_on.label = "Published on"

    expect(prepareRegistry(config).translationNs).toBeUndefined()
  })

  it("keeps a string as written and prepares a function as its translation, in the config's namespace or the one it names", () => {
    const fields = prepareRegistry(buildTestConfig()).collections.post.fields

    expect(fields.find(({ name }) => name === "title")?.label).toBe("Title")
    expect(fields.find(({ name }) => name === "reading_time")?.label).toEqual(
      buildTranslation("post.readingTime")
    )
    expect(fields.find(({ name }) => name === "published_on")?.label).toEqual({
      type: "translation",
      key: "fields.publishedOn",
      ns: "translation",
      options: { context: "short" },
    })
  })

  it("prepares every text of a collection and a block type", () => {
    const config = buildTestConfig()
    const [post] = config.collections
    const cardGrid = config.blocks!.find(({ slug }) => slug === "card_grid")!

    post.labels = { singular: textOf("post.singular"), plural: "Posts" }
    post.fields!.title.admin = { description: textOf("fields.titleHint") }
    post.fields!.layout = {
      type: FieldType.SELECT,
      label: "Layout",
      options: [
        { value: "standard", label: textOf("layout.standard") },
        { value: "wide", label: "Wide" },
      ],
      defaultValue: "standard",
    }
    post.areas!.sections.label = textOf("post.sections")
    post.admin = {
      ...post.admin,
      description: textOf("post.description"),
      actions: ({ defaultActions }) => [
        ...defaultActions,
        { type: ActionType.LINK, label: textOf("post.import"), to: "/import" },
      ],
      sections: [
        {
          key: "main",
          label: textOf("post.main"),
          fields: [
            {
              type: LayoutNodeType.TABS,
              tabs: [
                { label: textOf("post.tab"), fields: ["title"] },
                {
                  label: "Other",
                  fields: [
                    {
                      type: LayoutNodeType.GROUP,
                      label: textOf("post.group"),
                      description: textOf("post.groupHint"),
                      fields: ["slug"],
                    },
                  ],
                },
              ],
            },
          ],
        },
        buildRestSection(config, ["title", "slug"]),
      ],
    }
    cardGrid.labels = {
      singular: textOf("card_grid.singular"),
      plural: "Card grids",
    }
    cardGrid.areas!.items.label = textOf("card_grid.items")
    cardGrid.admin = {
      sections: [{ label: textOf("card_grid.main"), fields: ["title"] }],
    }

    const registry = prepareRegistry(config)
    const prepared = registry.collections.post

    expect(prepared.labels).toEqual({
      singular: buildTranslation("post.singular"),
      plural: "Posts",
    })
    expect(prepared.admin.description).toEqual(
      buildTranslation("post.description")
    )
    expect(prepared.admin.actions.at(-1)).toEqual({
      type: "link",
      label: buildTranslation("post.import"),
      to: "/import",
    })
    expect(
      prepared.fields.find(({ name }) => name === "title")?.description
    ).toEqual(buildTranslation("fields.titleHint"))
    expect(
      prepared.fields.find(({ name }) => name === "layout")?.options
    ).toEqual([
      { value: "standard", label: buildTranslation("layout.standard") },
      { value: "wide", label: "Wide" },
    ])
    expect(prepared.areas[0].label).toEqual(buildTranslation("post.sections"))
    expect(prepared.admin.sections[0]).toMatchObject({
      label: buildTranslation("post.main"),
      fields: [
        {
          type: LayoutNodeType.TABS,
          tabs: [
            { label: buildTranslation("post.tab"), fields: ["title"] },
            {
              label: "Other",
              fields: [
                {
                  type: LayoutNodeType.GROUP,
                  label: buildTranslation("post.group"),
                  description: buildTranslation("post.groupHint"),
                  fields: ["slug"],
                },
              ],
            },
          ],
        },
      ],
    })
    expect(registry.blocks.card_grid).toMatchObject({
      labels: {
        singular: buildTranslation("card_grid.singular"),
        plural: "Card grids",
      },
      areas: [{ name: "items", label: buildTranslation("card_grid.items") }],
      admin: { sections: [{ label: buildTranslation("card_grid.main") }] },
    })
  })

  it("quotes a translation's key in a startup error", () => {
    const config = buildTestConfig()
    config.collections[0].admin = {
      ...config.collections[0].admin,
      sections: [{ key: "main", label: textOf("post.main"), fields: [] }],
    }

    expect(findRegistryError(config)).toContain(
      'collection "post": admin section "post.main" lists no fields or areas'
    )
  })

  it("refuses a translation that names no namespace when the config sets none", () => {
    const config = buildTestConfig()
    delete config.admin

    expect(findRegistryError(config)).toContain(
      'collection "post": field "reading_time" label: the translation "post.readingTime" names no namespace'
    )
  })

  it.each(["", "translation", "medusa-plugin-cms", "manager-form-fields"])(
    'refuses the namespace "%s"',
    (translationNs) => {
      const config = buildTestConfig()
      config.admin = { translationNs }

      expect(findRegistryError(config)).toContain(
        `admin: "translationNs" needs a namespace of the project's own, not "${translationNs}"`
      )
    }
  )
})

/**
 * Puts the test tag's route under the post's in the test config's routes.
 *
 * @param config - The config, changed in place.
 */
const putTagUnderPost = (config: Config): void => {
  config.admin = {
    ...config.admin,
    routes: [
      {
        slug: "posts",
        collections: ["post"],
        children: [{ slug: "post_tags", collections: ["post_tag"] }],
      },
      {
        slug: "site_settings",
        label: "Settings",
        collections: ["site_settings", "menu_link"],
      },
      { slug: "footer", collections: ["footer"] },
      { slug: "page", collections: ["page"] },
      { slug: "product_page", collections: ["product_page"] },
      { slug: "product_settings", collections: ["product_settings"] },
      { slug: "post_author", collections: ["post_author"] },
    ],
  }
}

describe("prepareRegistry, on header actions", () => {
  it("gives a list collection a button per child of its route, then create, and a singleton none", () => {
    const config = buildTestConfig()
    putTagUnderPost(config)

    const {
      post,
      post_tag: tag,
      site_settings: siteSettings,
      menu_link: menuLink,
    } = prepareRegistry(config).collections

    expect(post.admin.actions).toEqual([
      { type: ActionType.ROUTE, route: "post_tags" },
      { type: ActionType.CREATE },
    ])
    expect(tag.admin.actions).toEqual([{ type: ActionType.CREATE }])
    expect(siteSettings.admin.actions).toEqual([])
    expect(menuLink.admin.actions).toEqual([{ type: ActionType.CREATE }])
  })

  it("runs an actions function once, on a copy of the defaults, keeping what it returns", () => {
    const config = buildTestConfig()
    putTagUnderPost(config)
    const actions = jest.fn(
      ({ defaultActions }: { defaultActions: CollectionAction[] }) => {
        defaultActions.push({
          type: ActionType.LINK,
          label: "Import",
          to: "/import",
        })

        return [defaultActions[2], defaultActions[1]]
      }
    )
    config.collections[0].admin = { ...config.collections[0].admin, actions }

    expect(prepareRegistry(config).collections.post.admin.actions).toEqual([
      { type: ActionType.LINK, label: "Import", to: "/import" },
      { type: ActionType.CREATE },
    ])
    expect(actions).toHaveBeenCalledTimes(1)
  })

  it("takes a list in place of the defaults", () => {
    const config = buildTestConfig()
    config.collections[0].admin = {
      ...config.collections[0].admin,
      actions: [{ type: ActionType.COLLECTION, collection: "site_settings" }],
    }

    expect(prepareRegistry(config).collections.post.admin.actions).toEqual([
      { type: ActionType.COLLECTION, collection: "site_settings" },
    ])
  })

  it.each([
    [
      "actions on a singleton",
      (config: Config) => {
        config.collections[2].admin = {
          ...config.collections[2].admin,
          actions: [{ type: ActionType.CREATE }],
        }
      },
      'collection "site_settings": a singleton takes no admin "actions", as it has no table',
    ],
    [
      "a function that throws",
      (config: Config) => {
        config.collections[0].admin!.actions = () => {
          throw new Error("no import yet")
        }
      },
      'collection "post": the admin "actions" function threw: no import yet',
    ],
    [
      "a function that returns no list",
      (config: Config) => {
        config.collections[0].admin!.actions = (() =>
          "create") as unknown as () => CollectionAction[]
      },
      'collection "post": admin "actions" must be a list of actions',
    ],
    [
      "an action of an unknown type",
      (config: Config) => {
        config.collections[0].admin!.actions = [
          { type: "delete" } as unknown as CollectionAction,
        ]
      },
      'collection "post": admin "actions" [0]: needs a type of create, collection, route, link',
    ],
    [
      "an action naming no route",
      (config: Config) => {
        config.collections[0].admin!.actions = [
          { type: ActionType.ROUTE, route: "gone" },
        ]
      },
      'collection "post": admin "actions" [0]: "route" "gone" is no route',
    ],
    [
      "an action naming no collection",
      (config: Config) => {
        config.collections[0].admin!.actions = [
          { type: ActionType.CREATE },
          { type: ActionType.COLLECTION, collection: "gone" },
        ]
      },
      'collection "post": admin "actions" [1]: "collection" "gone" is no collection on a route',
    ],
    [
      "a link without a label",
      (config: Config) => {
        config.collections[0].admin!.actions = [
          { type: ActionType.LINK, label: " ", to: "/import" },
        ]
      },
      'collection "post": admin "actions" [0]: a link needs a "label" and a "to" starting with "/"',
    ],
    [
      "a link outside the Admin's paths",
      (config: Config) => {
        config.collections[0].admin!.actions = [
          { type: ActionType.LINK, label: "Docs", to: "https://example.com" },
        ]
      },
      'collection "post": admin "actions" [0]: a link needs a "label" and a "to" starting with "/"',
    ],
    [
      "create twice",
      (config: Config) => {
        config.collections[0].admin!.actions = [
          { type: ActionType.CREATE },
          { type: ActionType.CREATE },
        ]
      },
      'collection "post": admin "actions" holds "create" twice',
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildTestConfig()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })
})

describe("prepareRegistry, on relationships", () => {
  const RelTarget = defineDocumentModel("test_rel_target", {
    prefix: "trt",
    columns: {
      referred_by: model.hasMany(() => RelReferrer, { mappedBy: "target" }),
      required_by: model.hasMany(() => RelRequired, { mappedBy: "target" }),
      tagged_in: model.manyToMany(() => RelTagged, { mappedBy: "targets" }),
    },
  })
  const RelReferrer = defineDocumentModel("test_rel_referrer", {
    prefix: "trr",
    columns: {
      target: model
        .belongsTo(() => RelTarget, { mappedBy: "referred_by" })
        .nullable(),
    },
  })
  const RelRequired = defineDocumentModel("test_rel_required", {
    prefix: "trq",
    columns: {
      target: model.belongsTo(() => RelTarget, { mappedBy: "required_by" }),
    },
  })
  const RelTagged = defineDocumentModel("test_rel_tagged", {
    prefix: "trg",
    columns: {
      targets: model.manyToMany(() => RelTarget, { mappedBy: "tagged_in" }),
    },
  })

  /**
   * Builds the test config with a collection that holds documents of the target through a `manyToMany`.
   *
   * @returns The config, the tagged collection last.
   */
  const buildConfigWithManyToMany = (): Config => {
    const config = buildConfigWithRelation()
    config.collections.push({
      slug: "rel_tagged",
      model: RelTagged,
      labels: { singular: "Tagged", plural: "Tagged" },
      admin: buildOneSectionAdmin(["target_ids"]),
      fields: {
        target_ids: {
          type: FieldType.RELATIONSHIP,
          relationTo: "rel_target",
          label: "Targets",
        },
      },
    })

    return config
  }

  /**
   * Builds the test config with a target collection and a collection pointing at it.
   *
   * @returns The config, the referrer's collection last.
   */
  const buildConfigWithRelation = (): Config => {
    const config = buildTestConfig()
    config.collections.push(
      {
        slug: "rel_target",
        model: RelTarget,
        labels: { singular: "Target", plural: "Targets" },
        fields: { title: { type: FieldType.TEXT, label: "Title" } },
        admin: buildOneSectionAdmin(["title"]),
      },
      {
        slug: "rel_referrer",
        model: RelReferrer,
        labels: { singular: "Referrer", plural: "Referrers" },
        admin: buildOneSectionAdmin(["target_id"]),
        fields: {
          target_id: {
            type: FieldType.RELATIONSHIP,
            relationTo: "rel_target",
            label: "Target",
            options: { hook: "targets" },
          },
        },
      }
    )

    return config
  }

  it("maps each relation of every kind to the collection it points at, the area model left out", () => {
    const { collections } = prepareRegistry(buildTestConfig())

    expect(collections.post.relations).toEqual({
      author: { type: "belongsTo", collection: "post_author" },
      related_post: { type: "belongsTo", collection: "post" },
      related_by: { type: "hasMany", collection: "post" },
      featured_in: { type: "hasMany", collection: "site_settings" },
      tags: { type: "manyToMany", collection: "post_tag" },
    })
    expect(collections.post_tag.relations).toEqual({
      posts: { type: "manyToMany", collection: "post" },
    })
    expect(collections.site_settings.relations).toEqual({
      featured_post: { type: "belongsTo", collection: "post" },
    })
  })

  it("maps no relation to a model no collection registers", () => {
    const withRelation = prepareRegistry(buildConfigWithRelation())
    const withManyToMany = prepareRegistry(buildConfigWithManyToMany())

    expect(withRelation.collections.rel_target.relations).toEqual({
      referred_by: { type: "hasMany", collection: "rel_referrer" },
    })
    expect(withManyToMany.collections.rel_target.relations).toEqual({
      referred_by: { type: "hasMany", collection: "rel_referrer" },
      tagged_in: { type: "manyToMany", collection: "rel_tagged" },
    })
  })

  it("prepares a relationship on a belongsTo's key, with its target and hook", () => {
    const referrer = prepareRegistry(buildConfigWithRelation()).collections
      .rel_referrer

    expect(referrer.fields).toEqual([
      expect.objectContaining({
        name: "target_id",
        kind: FieldType.RELATIONSHIP,
        relationTo: "rel_target",
        options: { hook: "targets" },
      }),
    ])
    expect(referrer.columns).toContain("target_id")
  })

  it("prepares a relationship on a manyToMany's key as a field of several ids", () => {
    const tagged = prepareRegistry(buildConfigWithManyToMany()).collections
      .rel_tagged

    expect(tagged.fields).toEqual([
      expect.objectContaining({
        name: "target_ids",
        kind: FieldType.RELATIONSHIP,
        relationTo: "rel_target",
        multiple: true,
        nullable: true,
      }),
    ])
    expect(tagged.columns).not.toContain("target_ids")
    expect(tagged.idsKeyRelations).toEqual({ target_ids: "targets" })
    expect(tagged.storeColumns.defaults).toContain("target_ids")
    expect(tagged.storeQuery.list.config.allowed).toContain("target_ids")
  })

  it("leaves a manyToMany the config lists no field for out of the relations a read loads", () => {
    const { rel_target } = prepareRegistry(
      buildConfigWithManyToMany()
    ).collections

    expect(rel_target.idsKeyRelations).toEqual({})
  })

  it("marks a relationship on a belongsTo's key as a field of one id", () => {
    const [field] = prepareRegistry(buildConfigWithRelation()).collections
      .rel_referrer.fields

    expect(field.multiple).toBe(false)
  })

  it("lets the store name a manyToMany's key in its defaults", () => {
    const config = buildConfigWithManyToMany()
    config.collections.at(-1)!.store = {
      list: { defaults: ["id", "target_ids"] },
    }

    expect(findRegistryError(config)).toBe("")
  })

  it("leaves a manyToMany's key out of the Admin list's filters", () => {
    const { adminListFilters } = prepareRegistry(buildConfigWithManyToMany())
      .collections.rel_tagged

    expect(adminListFilters.safeParse({ target_ids: "trt_1" }).success).toBe(
      false
    )
  })

  it.each<[string, (config: Config) => void, string]>([
    [
      "another field type on a manyToMany's key",
      (config) => {
        config.collections.at(-1)!.fields!.target_ids = {
          type: FieldType.TEXT_LIST,
          label: "Targets",
        }
      },
      'collection "rel_tagged": "target_ids" is the key of the relation "targets", so its field must be a relationship',
    ],
    [
      "a manyToMany relationship to a collection of another model",
      (config) => {
        config.collections.at(-1)!.fields!.target_ids = {
          type: FieldType.RELATIONSHIP,
          relationTo: "post_tag",
          label: "Targets",
        }
      },
      '"relationTo" "post_tag" is registered for TestPostTag, but the relation "targets" points at TestRelTarget',
    ],
    [
      "a key of ids that names no manyToMany",
      (config) => {
        config.collections.at(-1)!.fields!.tag_ids = {
          type: FieldType.RELATIONSHIP,
          relationTo: "post_tag",
          label: "Tags",
        }
      },
      'collection "rel_tagged": "tag_ids" is not a column of test_rel_tagged',
    ],
    [
      "a manyToMany's key as the title",
      (config) => {
        config.collections.at(-1)!.admin = {
          ...config.collections.at(-1)!.admin,
          useAsTitle: "target_ids",
        }
      },
      'admin "useAsTitle" "target_ids" is not a scalar column',
    ],
    [
      "a manyToMany's key as a column of the table",
      (config) => {
        config.collections.at(-1)!.admin = {
          ...config.collections.at(-1)!.admin,
          table: { columns: [{ field: "target_ids" }] },
        }
      },
      'admin "table" column [0] "field" "target_ids" is not a scalar column',
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildConfigWithManyToMany()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })

  it("lets the table show a relationship's key", () => {
    const config = buildConfigWithRelation()
    config.collections.at(-1)!.admin = {
      ...config.collections.at(-1)!.admin,
      useAsTitle: "target_id",
      table: { columns: [{ field: "target_id" }] },
    }

    expect(findRegistryError(config)).toBe("")
  })

  it("takes a required relationship whose schema refuses null", () => {
    const config = buildConfigWithRelation()
    config.collections.push({
      slug: "rel_required",
      model: RelRequired,
      labels: { singular: "Required", plural: "Required" },
      admin: buildOneSectionAdmin(["target_id"]),
      fields: {
        target_id: {
          type: FieldType.RELATIONSHIP,
          relationTo: "rel_target",
          label: "Target",
          serverValidation: z.string(),
        },
      },
    })

    expect(
      prepareRegistry(config).collections.rel_required.fields[0].required
    ).toBe("always")
  })

  it.each<[string, (config: Config) => void, string]>([
    [
      "a relationship on a column that is no belongsTo's key",
      (config) => {
        config.collections.at(-1)!.fields!.title = {
          type: FieldType.RELATIONSHIP,
          relationTo: "rel_target",
          label: "Title",
        }
      },
      'collection "rel_referrer": relationship "title" must sit on the foreign key of a belongsTo',
    ],
    [
      "a relationship without its relationTo",
      (config) => {
        config.collections.at(-1)!.fields!.target_id = {
          type: FieldType.RELATIONSHIP,
          relationTo: " ",
          label: "Target",
        }
      },
      'relationship "target_id" needs the collection it points at, its "relationTo"',
    ],
    [
      "a relationship to no collection",
      (config) => {
        config.collections.at(-1)!.fields!.target_id = {
          type: FieldType.RELATIONSHIP,
          relationTo: "nowhere",
          label: "Target",
        }
      },
      'relationship "target_id": "relationTo" "nowhere" is not a collection',
    ],
    [
      "a relationship to a block",
      (config) => {
        config.collections.at(-1)!.fields!.target_id = {
          type: FieldType.RELATIONSHIP,
          relationTo: "card_grid",
          label: "Target",
        }
      },
      'relationship "target_id" points at the block "card_grid"; a relation points at a collection',
    ],
    [
      "a relationship to a collection of another model",
      (config) => {
        config.collections.at(-1)!.fields!.target_id = {
          type: FieldType.RELATIONSHIP,
          relationTo: "post_tag",
          label: "Target",
        }
      },
      '"relationTo" "post_tag" is registered for TestPostTag, but the relation "target" points at TestRelTarget',
    ],
    [
      "another field type on a belongsTo's key",
      (config) => {
        config.collections.at(-1)!.fields!.target_id = {
          type: FieldType.TEXT,
          label: "Target",
        }
      },
      '"target_id" is the key of the relation "target", so its field must be a relationship',
    ],
    [
      "a relationship naming an empty hook",
      (config) => {
        config.collections.at(-1)!.fields!.target_id = {
          type: FieldType.RELATIONSHIP,
          relationTo: "rel_target",
          label: "Target",
          options: { hook: " " },
        }
      },
      'relationship "target_id" needs a hook name',
    ],
    [
      "a relationship naming a built-in hook",
      (config) => {
        config.collections.at(-1)!.fields!.target_id = {
          type: FieldType.RELATIONSHIP,
          relationTo: "rel_target",
          label: "Target",
          options: { hook: "mostra:products" },
        }
      },
      'relationship "target_id" takes its options from its relationTo collection, so it cannot name a built-in hook',
    ],
    [
      "a required belongsTo the config does not list",
      (config) => {
        config.collections.push({
          slug: "rel_required",
          model: RelRequired,
          labels: { singular: "Required", plural: "Required" },
          // A field of its own, so the relation's key is the one thing the config leaves out.
          fields: { title: { type: FieldType.TEXT, label: "Title" } },
          admin: buildOneSectionAdmin(["title"]),
        })
      },
      'collection "rel_required": "target_id" is required by the relation "target", so the config must list it as a relationship field',
    ],
    [
      "a required relationship whose schema lets null through",
      (config) => {
        config.collections.push({
          slug: "rel_required",
          model: RelRequired,
          labels: { singular: "Required", plural: "Required" },
          admin: buildOneSectionAdmin(["target_id"]),
          fields: {
            target_id: {
              type: FieldType.RELATIONSHIP,
              relationTo: "rel_target",
              label: "Target",
            },
          },
        })
      },
      '"target_id" is required by its column, so its field\'s "serverValidation" must refuse an empty value',
    ],
    [
      "a relationship on a block",
      (config) => {
        config.blocks![0].fields = {
          ...config.blocks![0].fields,
          title: {
            type: FieldType.RELATIONSHIP,
            relationTo: "post",
            label: "Title",
          },
        }
      },
      'field "title" is a relationship, which a block cannot hold',
    ],
  ])("refuses %s", (_name, breakConfig, expected) => {
    const config = buildConfigWithRelation()
    breakConfig(config)

    expect(findRegistryError(config)).toContain(expected)
  })
})
