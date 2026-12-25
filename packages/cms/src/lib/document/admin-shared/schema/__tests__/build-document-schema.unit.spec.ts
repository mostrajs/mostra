import { z } from "zod"
import {
  buildDocumentSchema,
  type DocumentSchemaOptions,
} from "../build-document-schema"
import { BoldFeature } from "../../../../../shared/rich-text/features/bold-feature"
import { LinkFeature } from "../../../../../shared/rich-text/features/link-feature"
import { prepareRegistry } from "../../../../registry/definition/prepare-registry"
import { buildDocumentErrors } from "../../../schema/build-document-errors"
import { buildTestConfig } from "../../../../__tests__/fixtures"
import { CONTROL_CHARACTERS_MESSAGE } from "../../../../../shared/sanitize/constants/control-characters"
import type { Config } from "../../../../config/types/config"
import type { DocumentError } from "../../types/document-errors"
import type { FieldSchemas } from "../../../../field/admin-shared/types/field-schemas"
import { DocumentStatus } from "../../../../collection"
import { FieldRequired } from "../../../../../shared/field/constants/field-required"
import { DocumentSchemaMode } from "../../constants/document-schema-mode"
import { FieldType } from "../../../../config/admin-shared/constants/field-type"
import { EditMode } from "../../../../config/admin-shared/constants/edit-mode"

/** An image with text's body: a rich text document of one paragraph. */
const HOT = {
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text: "Hot" }] },
    ],
  },
}

// The schema reads a collection's fields only.
const { fields } = prepareRegistry(buildTestConfig()).collections.post
const post = { fields }

/**
 * Validates a document of the test post collection.
 *
 * @param document - The submitted document.
 * @param mode - The schema's mode, `shape` by default.
 * @returns The errors, empty when the document is valid.
 */
const findPostErrors = (
  document: unknown,
  mode: DocumentSchemaMode = DocumentSchemaMode.SHAPE
): DocumentError[] => {
  const result = buildDocumentSchema(z, post, { mode }).safeParse(document)

  return result.success ? [] : buildDocumentErrors(result.error.issues)
}

/**
 * Validates a document of the test post collection with schemas, as the server does.
 *
 * @param document - The submitted document.
 * @param fieldSchemas - Per field, its schemas.
 * @param mode - The schema's mode, `shape` by default.
 * @returns The errors, empty when the document is valid.
 */
const findSchemaErrors = (
  document: unknown,
  fieldSchemas: Record<string, FieldSchemas>,
  mode: DocumentSchemaMode = DocumentSchemaMode.SHAPE
): DocumentError[] => {
  const result = buildDocumentSchema(z, post, {
    mode,
    schemas: { fields: fieldSchemas, model: {} },
  }).safeParse(document)

  return result.success ? [] : buildDocumentErrors(result.error.issues)
}

/**
 * Lists the paths of the errors.
 *
 * @param errors - The errors.
 * @returns Their paths.
 */
const listPaths = (errors: DocumentError[]) => errors.map(({ path }) => path)

describe("buildDocumentSchema", () => {
  it("takes a relationship's id or null, never an empty id", () => {
    const schema = buildDocumentSchema(
      z,
      {
        fields: [
          {
            name: "target_id",
            kind: FieldType.RELATIONSHIP,
            label: "Target",
            searchable: false,
            translatable: false,
            nullable: true,
            multiline: false,
            relationTo: "post",
          },
        ],
      },
      { mode: DocumentSchemaMode.SHAPE }
    )

    expect(schema.safeParse({ target_id: "tpost_1" }).success).toBe(true)
    expect(schema.safeParse({ target_id: null }).success).toBe(true)
    expect(schema.safeParse({ target_id: "" }).success).toBe(false)
  })

  it("takes a manyToMany's list of ids, never an empty or a repeated id", () => {
    const schema = buildDocumentSchema(
      z,
      {
        fields: [
          {
            name: "tag_ids",
            kind: FieldType.RELATIONSHIP,
            label: "Tags",
            searchable: false,
            translatable: false,
            nullable: true,
            multiline: false,
            relationTo: "post_tag",
            multiple: true,
          },
        ],
      },
      { mode: DocumentSchemaMode.SHAPE }
    )

    expect(schema.safeParse({ tag_ids: ["tptag_1", "tptag_2"] }).success).toBe(
      true
    )
    expect(schema.safeParse({ tag_ids: [] }).success).toBe(true)
    expect(schema.safeParse({ tag_ids: "tptag_1" }).success).toBe(false)
    expect(schema.safeParse({ tag_ids: ["tptag_1", ""] }).success).toBe(false)
    expect(schema.safeParse({ tag_ids: ["tptag_1", "tptag_1"] }).success).toBe(
      false
    )
  })

  it("accepts a document with every field kind of the collection", () => {
    expect(
      findPostErrors({
        title: "Soup",
        slug: "tomato-soup",
        reading_time: 4,
        featured: true,
        published_on: "2026-11-08T10:00:00.000Z",
        layout: "wide",
        keywords: ["red", "warm"],
        cover: "asset_1",
        notes: "Simmer",
      })
    ).toEqual([])
  })

  it.each([
    ["title", 1],
    ["slug", "Tomato Soup"],
    ["reading_time", "four"],
    ["featured", "yes"],
    ["published_on", "yesterday"],
    ["layout", "medium"],
    ["keywords", "red"],
    ["cover", 7],
    ["cover", ["a.jpg"]],
    ["gallery", "a.png"],
  ])("refuses a wrong value of %s", (name, value) => {
    expect(
      listPaths(findPostErrors({ notes: "Simmer", [name]: value }))
    ).toEqual([name])
  })

  it("refuses a file of a media list that is not a text, at its place", () => {
    expect(
      listPaths(findPostErrors({ notes: "Simmer", gallery: [7] }))
    ).toEqual(["gallery.0"])
  })

  it("accepts one file as a text and several as a list of texts", () => {
    expect(
      findPostErrors({
        notes: "Simmer",
        cover: "a.jpg",
        gallery: ["b.png", "c.pdf"],
      })
    ).toEqual([])
  })

  it("refuses more files than a media field's max", () => {
    expect(
      findPostErrors({
        notes: "Simmer",
        gallery: ["a.png", "b.png", "c.png", "d.png"],
      })
    ).toEqual([{ path: "gallery", message: "Keep at most 3 files" }])
  })

  it("accepts null for an optional field", () => {
    expect(findPostErrors({ notes: "Simmer", reading_time: null })).toEqual([])
  })

  describe("with comboboxes", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.COMBOBOX,
      label: "Cover",
      options: { hook: "covers" },
    }
    config.collections[0].fields!.layout = {
      type: FieldType.COMBOBOX,
      label: "Layout",
      options: [
        { value: "standard", label: "Standard" },
        { value: "wide", label: "Wide" },
      ],
      defaultValue: "standard",
    }
    const comboboxPost = {
      fields: prepareRegistry(config).collections.post.fields,
    }

    /**
     * Validates a document of the post collection whose cover takes its options from a hook and whose
     * layout lists them.
     *
     * @param document - The submitted document.
     * @returns The errors, empty when the document is valid.
     */
    const findComboboxErrors = (document: unknown): DocumentError[] => {
      const result = buildDocumentSchema(z, comboboxPost, {
        mode: DocumentSchemaMode.SHAPE,
      }).safeParse(document)

      return result.success ? [] : buildDocumentErrors(result.error.issues)
    }

    it("accepts any text from a hook, as no list is known on the server", () => {
      expect(findComboboxErrors({ notes: "Simmer", cover: "prod_01" })).toEqual(
        []
      )
    })

    it("refuses a value from a hook with a control character", () => {
      expect(
        findComboboxErrors({ notes: "Simmer", cover: "prod_01\u0000" })
      ).toEqual([{ path: "cover", message: CONTROL_CHARACTERS_MESSAGE }])
    })

    it("refuses a value from a hook that is not a text", () => {
      expect(
        listPaths(findComboboxErrors({ notes: "Simmer", cover: 7 }))
      ).toEqual(["cover"])
    })

    it("refuses a value the listed options do not hold", () => {
      expect(
        listPaths(findComboboxErrors({ notes: "Simmer", layout: "medium" }))
      ).toEqual(["layout"])
    })
  })

  describe("with comboboxes of several values", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.keywords = {
      type: FieldType.COMBOBOX,
      label: "Keywords",
      multiple: true,
      max: 2,
      options: { hook: "keywords" },
    }
    config.collections[0].fields!.gallery = {
      type: FieldType.COMBOBOX,
      label: "Gallery",
      multiple: true,
      options: [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ],
    }
    const multiplePost = {
      fields: prepareRegistry(config).collections.post.fields,
    }

    /**
     * Validates a document of the post collection whose keywords come from a hook, at most two, and
     * whose gallery lists its options.
     *
     * @param document - The submitted document.
     * @returns The errors, empty when the document is valid.
     */
    const findMultipleErrors = (document: unknown): DocumentError[] => {
      const result = buildDocumentSchema(z, multiplePost, {
        mode: DocumentSchemaMode.SHAPE,
      }).safeParse(document)

      return result.success ? [] : buildDocumentErrors(result.error.issues)
    }

    it("accepts texts from a hook up to max, and listed values", () => {
      expect(
        findMultipleErrors({
          notes: "Simmer",
          keywords: ["prod_1", "prod_2"],
          gallery: ["a", "b"],
        })
      ).toEqual([])
    })

    it("refuses more values than max with one message", () => {
      expect(
        findMultipleErrors({ notes: "Simmer", keywords: ["1", "2", "3"] })
      ).toEqual([{ path: "keywords", message: "Choose at most 2 options" }])
    })

    it("refuses a text in place of a list once, as a wrong type", () => {
      expect(
        listPaths(findMultipleErrors({ notes: "Simmer", keywords: "prod_1" }))
      ).toEqual(["keywords"])
    })

    it("refuses a listed value the options do not hold, at its place", () => {
      expect(
        listPaths(findMultipleErrors({ notes: "Simmer", gallery: ["a", "c"] }))
      ).toEqual(["gallery.1"])
    })
  })

  it("refuses unknown keys, system and CMS columns among them", () => {
    expect(
      findPostErrors({
        notes: "Simmer",
        id: "tpost_1",
        mostra_status: DocumentStatus.PUBLISHED,
      })
    ).toEqual([
      { path: "id", message: "Unknown field" },
      { path: "mostra_status", message: "Unknown field" },
    ])
  })

  it("refuses a column the config lists as no field as unknown", () => {
    const withoutReadingTime: typeof post = {
      ...post,
      fields: post.fields.filter(({ name }) => name !== "reading_time"),
    }
    const result = buildDocumentSchema(z, withoutReadingTime, {
      mode: DocumentSchemaMode.SHAPE,
    }).safeParse({ notes: "Simmer", reading_time: 2 })

    expect(result.success).toBe(false)
  })

  it("requires a field that is always required in every mode", () => {
    expect(findPostErrors({ title: "Soup" })).toEqual([
      { path: "notes", message: "Required" },
    ])
  })

  it("requires the publish fields only at publish, an empty text included", () => {
    expect(findPostErrors({ notes: "Simmer" })).toEqual([])
    expect(
      findPostErrors({ notes: "Simmer", title: "" }, DocumentSchemaMode.PUBLISH)
    ).toEqual([{ path: "title", message: "Required" }])
  })

  it("requires a field filled from its source only once it is filled", () => {
    const withSlug: typeof post = {
      ...post,
      fields: post.fields.map((field) =>
        field.name === "slug"
          ? { ...field, required: FieldRequired.ALWAYS }
          : field
      ),
    }
    /**
     * Validates a post whose slug is required at every save.
     *
     * @param beforeFill - Whether the server has yet to fill the slug.
     * @returns The paths of the errors.
     */
    const listSlugPaths = (beforeFill: boolean) =>
      listPaths(
        buildDocumentErrors(
          buildDocumentSchema(z, withSlug, {
            mode: DocumentSchemaMode.SHAPE,
            beforeFill,
          }).safeParse({ notes: "Simmer" }).error?.issues ?? []
        )
      )

    expect(listSlugPaths(true)).toEqual([])
    expect(listSlugPaths(false)).toEqual(["slug"])
  })

  it("requires in a partial body only the fields whose keys it holds", () => {
    /**
     * Validates the body of an edit.
     *
     * @param document - The submitted document.
     * @returns The errors, empty when the document is valid.
     */
    const findPartialErrors = (document: Record<string, unknown>) =>
      buildDocumentErrors(
        buildDocumentSchema(z, post, {
          mode: DocumentSchemaMode.SHAPE,
          partial: true,
        }).safeParse(document).error?.issues ?? []
      )

    expect(findPartialErrors({ title: "Soup" })).toEqual([])
    expect(findPartialErrors({ notes: null })).toEqual([
      { path: "notes", message: "Required" },
    ])
    expect(findPartialErrors({ notes: "" })).toEqual([
      { path: "notes", message: "Required" },
    ])
  })

  it("applies a field's schema to a filled value with its own message", () => {
    const schemas = {
      title: { save: z.string().min(3, "Use at least 3 characters") },
    }

    expect(findSchemaErrors({ notes: "Simmer", title: "ab" }, schemas)).toEqual(
      [{ path: "title", message: "Use at least 3 characters" }]
    )
    expect(
      findSchemaErrors({ notes: "Simmer", title: "Soup" }, schemas)
    ).toEqual([])
  })

  it("keeps a filled value's message of the schema when the schema gives none", () => {
    const [error] = findSchemaErrors(
      { notes: "Simmer", title: "ab" },
      { title: { save: z.string().min(3) } }
    )

    expect(error.path).toBe("title")
    expect(error.message).not.toBe("Required")
  })

  it("refuses an empty value its schema needs with Required, an empty text and null alike", () => {
    const schemas = { notes: { save: z.string().min(3, "Too short") } }

    expect(findSchemaErrors({ notes: "" }, schemas)).toEqual([
      { path: "notes", message: "Required" },
    ])
    expect(findSchemaErrors({ notes: null }, schemas)).toEqual([
      { path: "notes", message: "Required" },
    ])
  })

  it("gives the schema's own message for an empty value when it has one", () => {
    expect(
      findSchemaErrors(
        { notes: "" },
        { notes: { save: z.string({ error: "Add the notes" }) } }
      )
    ).toEqual([{ path: "notes", message: "Add the notes" }])
  })

  it("lets an empty value through a schema that allows one, and a field with no schema", () => {
    expect(
      findSchemaErrors(
        { title: null },
        { title: { save: z.string().max(70).nullish() } }
      )
    ).toEqual([])
    expect(
      findSchemaErrors({ notes: "Simmer", reading_time: null }, {})
    ).toEqual([])
  })

  it("runs the schema of a publish at a publish only", () => {
    const schemas = { title: { publish: z.string() } }

    expect(findSchemaErrors({ title: "" }, schemas)).toEqual([])
    expect(
      findSchemaErrors({ title: "" }, schemas, DocumentSchemaMode.PUBLISH)
    ).toEqual([{ path: "title", message: "Required" }])
  })

  it("refuses an empty list its schema needs", () => {
    expect(
      findSchemaErrors(
        { notes: "Simmer", keywords: [] },
        { keywords: { save: z.array(z.string()) } }
      )
    ).toEqual([{ path: "keywords", message: "Required" }])
  })

  it("hands a date to its schema as its ISO text", () => {
    const schemas = { published_on: { save: z.string().startsWith("2026") } }

    expect(
      findSchemaErrors(
        { notes: "Simmer", published_on: new Date("2026-11-08T10:00:00.000Z") },
        schemas
      )
    ).toEqual([])
  })

  it("leaves a wrong type to its own error, apart from the schema", () => {
    expect(
      listPaths(
        findSchemaErrors(
          { notes: "Simmer", title: 1 },
          { title: { save: z.string().min(3) } }
        )
      )
    ).toEqual(["title"])
  })

  it("checks a field's word in place of the schemas the Admin does not have", () => {
    expect(findPostErrors({ title: "Soup", notes: "" })).toEqual([
      { path: "notes", message: "Required" },
    ])
    expect(
      findPostErrors({ notes: "Simmer" }, DocumentSchemaMode.PUBLISH)
    ).toEqual([{ path: "title", message: "Required" }])
  })

  it("reports a missing value next to the type errors", () => {
    expect(listPaths(findPostErrors({ reading_time: "four" }))).toEqual([
      "reading_time",
      "notes",
    ])
  })

  it("refuses a body that is not an object", () => {
    expect(listPaths(findPostErrors("soup"))).toEqual([""])
  })

  it("refuses a list with one error, none for the fields it cannot have", () => {
    expect(listPaths(findPostErrors([]))).toEqual([""])
  })
})

/**
 * Validates a post with its areas, as the server will check it.
 *
 * @param document - The submitted document.
 * @param options - The schema's options; `shape` when no mode is given.
 * @param configure - Changes the test config before the registry is built.
 * @returns The errors, empty when the document is valid.
 */
const findAreaErrors = (
  document: unknown,
  options: Partial<DocumentSchemaOptions> = {},
  configure: (config: Config) => void = () => {}
): DocumentError[] => {
  const config = buildTestConfig()
  configure(config)
  const registry = prepareRegistry(config)
  const result = buildDocumentSchema(
    z,
    {
      ...registry.collections.post,
      blocks: Object.values(registry.blocks),
      maxDepth: registry.maxDepth,
    },
    { mode: DocumentSchemaMode.SHAPE, ...options }
  ).safeParse(document)

  return result.success ? [] : buildDocumentErrors(result.error.issues)
}

describe("buildDocumentSchema, on control characters", () => {
  it("refuses one in a text, a list's item and a media value, at each path", () => {
    expect(
      findPostErrors({
        notes: "Simmer",
        title: "Soup\u0000",
        keywords: ["hot", "spicy\u001b"],
        cover: "file_01\u0000",
        gallery: ["file_02", "file_03\u007f"],
      })
    ).toEqual([
      { path: "title", message: CONTROL_CHARACTERS_MESSAGE },
      { path: "keywords.1", message: CONTROL_CHARACTERS_MESSAGE },
      { path: "cover", message: CONTROL_CHARACTERS_MESSAGE },
      { path: "gallery.1", message: CONTROL_CHARACTERS_MESSAGE },
    ])
  })

  it("keeps a textarea's line breaks and tabs, and refuses them in a one-line text", () => {
    expect(findPostErrors({ notes: "Chop\r\n\tthen simmer" })).toEqual([])
    expect(
      listPaths(findPostErrors({ notes: "Simmer", title: "Soup\nof the day" }))
    ).toEqual(["title"])
  })

  it("takes a text with markup and symbols as it is", () => {
    expect(
      findPostErrors({ notes: "a < b & <b>c</b>", title: "Zupa – gorąca ✓" })
    ).toEqual([])
  })
})

describe("buildDocumentSchema, on links", () => {
  const REFUSED =
    "Use a link starting with http://, https://, mailto:, tel: or /"

  /**
   * Validates a post whose cover, a text column, is a `url` field.
   *
   * @param document - The submitted document.
   * @param linkPolicy - The field's own links.
   * @returns The errors, empty when the document is valid.
   */
  const findLinkErrors = (
    document: Record<string, unknown>,
    linkPolicy?: { protocols?: string[]; relative?: boolean }
  ): DocumentError[] => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.URL,
      label: "Link",
      ...(linkPolicy && { linkPolicy }),
    }
    const result = buildDocumentSchema(
      z,
      { fields: prepareRegistry(config).collections.post.fields },
      { mode: DocumentSchemaMode.SHAPE }
    ).safeParse({ notes: "Simmer", ...document })

    return result.success ? [] : buildDocumentErrors(result.error.issues)
  }

  it.each(["/about", "#faq", "https://example.com", "mailto:hi@example.com"])(
    "takes %s as it is",
    (cover) => {
      expect(findLinkErrors({ cover })).toEqual([])
    }
  )

  it.each(["javascript:alert(1)", "//evil.example", "example.com"])(
    "refuses %s at the field, naming the allowed forms",
    (cover) => {
      expect(findLinkErrors({ cover })).toEqual([
        { path: "cover", message: REFUSED },
      ])
    }
  )

  it("follows the field's own links", () => {
    expect(
      findLinkErrors(
        { cover: "/about" },
        { protocols: ["https"], relative: false }
      )
    ).toEqual([{ path: "cover", message: "Use a link starting with https://" }])
  })

  it("reports a control character once, without the link's message", () => {
    expect(findLinkErrors({ cover: "/about\u0000" })).toEqual([
      { path: "cover", message: CONTROL_CHARACTERS_MESSAGE },
    ])
  })
})

describe("buildDocumentSchema, on rich text", () => {
  /**
   * Builds a document of one paragraph.
   *
   * @param children - The paragraph's nodes.
   * @returns The document.
   */
  const buildRichText = (...children: Record<string, unknown>[]) => ({
    root: {
      type: "root",
      children: [{ type: "paragraph", children }],
    },
  })

  const EMPTY = buildRichText()

  /**
   * Validates a post whose cover, a text column, is a `richtext` field, with its schemas, as the
   * server does.
   *
   * @param document - The submitted document.
   * @param field - The field's own keys.
   * @returns The errors, empty when the document is valid.
   */
  const findRichTextErrors = (
    document: Record<string, unknown>,
    field: Record<string, unknown> = {}
  ): DocumentError[] => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.RICHTEXT,
      label: "Body",
      ...field,
    }
    const { fields, schemas } = prepareRegistry(config).collections.post
    const result = buildDocumentSchema(
      z,
      { fields },
      { mode: DocumentSchemaMode.SHAPE, schemas }
    ).safeParse({ notes: "Simmer", ...document })

    return result.success ? [] : buildDocumentErrors(result.error.issues)
  }

  it("takes a document its features allow, and nothing", () => {
    expect(
      findRichTextErrors({
        cover: buildRichText({ type: "text", text: "Hot", format: 1 }),
      })
    ).toEqual([])
    expect(findRichTextErrors({ cover: null })).toEqual([])
  })

  it.each([
    ["a text", "Hot", "This value is not a rich text document"],
    [
      "an unknown node",
      buildRichText({ type: "image", src: "/a.png" }),
      'Remove the "image" element: this field does not allow it',
    ],
    [
      "a javascript link",
      buildRichText({
        type: "link",
        url: "javascript:alert(1)",
        children: [{ type: "text", text: "a" }],
      }),
      "Use a link starting with http://, https://, mailto:, tel: or /",
    ],
  ])("refuses %s at the field", (_name, cover, message) => {
    expect(findRichTextErrors({ cover })).toEqual([{ path: "cover", message }])
  })

  it("refuses a heading the field does not allow", () => {
    expect(
      findRichTextErrors(
        {
          cover: {
            root: {
              type: "root",
              children: [{ type: "heading", tag: "h2", children: [] }],
            },
          },
        },
        { features: [BoldFeature()] }
      )
    ).toEqual([
      {
        path: "cover",
        message: "Remove the headings: this field does not allow them",
      },
    ])
  })

  it("refuses a link its link feature's policy refuses, though the config's allows it", () => {
    expect(
      findRichTextErrors(
        {
          cover: buildRichText({
            type: "link",
            url: "/about",
            children: [{ type: "text", text: "a" }],
          }),
        },
        { features: [LinkFeature({ linkPolicy: { relative: false } })] }
      )
    ).toEqual([
      {
        path: "cover",
        message: "Use a link starting with http://, https://, mailto: or tel:",
      },
    ])
  })

  it("counts a document without text as empty: required by a schema refusing null, null to an optional one", () => {
    expect(
      findRichTextErrors(
        { cover: EMPTY },
        { serverValidation: z.looseObject({}) }
      )
    ).toEqual([{ path: "cover", message: "Required" }])
    expect(
      findRichTextErrors(
        { cover: EMPTY },
        { serverValidation: z.looseObject({}).nullish() }
      )
    ).toEqual([])
  })

  it("hands a filled document to the field's schema", () => {
    const serverValidation = z.looseObject({
      root: z.looseObject({ children: z.array(z.unknown()).max(1) }),
    })
    const cover = {
      root: {
        type: "root",
        children: [
          { type: "paragraph", children: [{ type: "text", text: "a" }] },
          { type: "paragraph", children: [{ type: "text", text: "b" }] },
        ],
      },
    }

    expect(findRichTextErrors({ cover }, { serverValidation })).toHaveLength(1)
  })

  it("marks an empty document of a required field in the Admin, without schemas", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.RICHTEXT,
      label: "Body",
      serverValidation: z.looseObject({}),
    }
    const { fields } = prepareRegistry(config).collections.post
    const result = buildDocumentSchema(
      z,
      { fields },
      { mode: DocumentSchemaMode.SHAPE }
    ).safeParse({ notes: "Simmer", cover: EMPTY })

    expect(
      result.success ? [] : buildDocumentErrors(result.error.issues)
    ).toEqual([{ path: "cover", message: "Required" }])
  })

  it("refuses a block's document at its path", () => {
    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [
            {
              mostra_block_type: "image_text",
              body: buildRichText({
                type: "text",
                text: "a",
                style: "color: red",
              }),
            },
          ],
        },
        {},
        (config) => {
          config.blocks!.find(
            ({ slug }) => slug === "image_text"
          )!.fields!.body = { type: FieldType.RICHTEXT, label: "Body" }
        }
      )
    ).toEqual([
      {
        path: "sections.0.body",
        message: "Remove the inline styles from the text",
      },
    ])
  })
})

describe("buildDocumentSchema, on areas", () => {
  it("accepts blocks of the area's types, in any order, with or without an id", () => {
    expect(
      findAreaErrors({
        notes: "Simmer",
        sections: [
          { mostra_block_type: "card_grid", title: "Chop" },
          { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
          { mostra_block_type: "card_grid", title: null },
        ],
      })
    ).toEqual([])
  })

  it("accepts a type the area does not allow only as its id and type", () => {
    /**
     * Sets card grids as the only type the post's area allows.
     *
     * @param config - The config, changed in place.
     */
    const pushCardGridsOnly = (config: Config) => {
      config.collections[0].areas!.sections.blocks = ["card_grid"]
    }

    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [{ id: "timgtx_1", mostra_block_type: "image_text" }],
        },
        {},
        pushCardGridsOnly
      )
    ).toEqual([])
    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [
            { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
            { mostra_block_type: "banner" },
          ],
        },
        {},
        pushCardGridsOnly
      )
    ).toEqual([
      { path: "sections.0.body", message: "Unknown field" },
      { path: "sections.1.id", message: expect.any(String) },
    ])
  })

  it("refuses a block without a type and an unknown key on a block", () => {
    expect(
      listPaths(
        findAreaErrors({
          notes: "Simmer",
          sections: [
            { title: "Chop" },
            { mostra_block_type: "card_grid", nope: 1 },
          ],
        })
      )
    ).toEqual(["sections.0.mostra_block_type", "sections.1.nope"])
  })

  it("requires a block's publish fields at their path only at publish", () => {
    const document = {
      title: "Soup",
      notes: "Simmer",
      sections: [{ mostra_block_type: "card_grid" }],
    }

    expect(findAreaErrors(document)).toEqual([])
    expect(
      findAreaErrors(document, { mode: DocumentSchemaMode.PUBLISH })
    ).toEqual([{ path: "sections.0.title", message: "Required" }])
  })

  it("checks an area's minRows and maxRows only at publish", () => {
    /**
     * Sets how many blocks the post's area takes.
     *
     * @param config - The config, changed in place.
     */
    const pushAreaLimits = (config: Config) => {
      config.collections[0].areas!.sections.minRows = 1
      config.collections[0].areas!.sections.maxRows = 2
    }
    const imageText = { mostra_block_type: "image_text", body: HOT }

    expect(
      findAreaErrors({ notes: "Simmer", sections: [] }, {}, pushAreaLimits)
    ).toEqual([])
    expect(
      findAreaErrors(
        { title: "Soup", notes: "Simmer", sections: [] },
        { mode: DocumentSchemaMode.PUBLISH },
        pushAreaLimits
      )
    ).toEqual([{ path: "sections", message: "Add at least 1 block" }])
    expect(
      findAreaErrors(
        {
          title: "Soup",
          notes: "Simmer",
          sections: [imageText, imageText, imageText],
        },
        { mode: DocumentSchemaMode.PUBLISH },
        pushAreaLimits
      )
    ).toEqual([{ path: "sections", message: "Keep at most 2 blocks" }])
  })

  it("answers a text sent in place of an area with limits once, as not a list", () => {
    /**
     * Sets how many blocks the post's area takes.
     *
     * @param config - The config, changed in place.
     */
    const pushAreaLimits = (config: Config) => {
      config.collections[0].areas!.sections.minRows = 2
      config.collections[0].areas!.sections.maxRows = 3
    }
    /**
     * Validates a post whose area is the given text, at a publish.
     *
     * @param sections - The text sent in place of the area.
     * @returns The errors.
     */
    const findTextAreaErrors = (sections: string) =>
      findAreaErrors(
        { title: "Soup", notes: "Simmer", sections },
        { mode: DocumentSchemaMode.PUBLISH },
        pushAreaLimits
      )

    expect(findTextAreaErrors("a")).toEqual([
      {
        path: "sections",
        message: "Invalid input: expected array, received string",
      },
    ])
    expect(findTextAreaErrors("abcdef")).toEqual([
      {
        path: "sections",
        message: "Invalid input: expected array, received string",
      },
    ])
  })

  it("applies a block field's validation with its own message", () => {
    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [{ mostra_block_type: "card_grid", title: "Go" }],
        },
        {
          blockSchemas: {
            card_grid: {
              fields: {
                title: {
                  save: z.string().min(3, "Use at least 3 characters"),
                },
              },
              model: {},
            },
          },
        }
      )
    ).toEqual([
      { path: "sections.0.title", message: "Use at least 3 characters" },
    ])
  })

  it("leaves an area key absent from a partial body unchecked, and checks a present one whole", () => {
    expect(
      findAreaErrors(
        { title: "Soup" },
        { mode: DocumentSchemaMode.PUBLISH, partial: true }
      )
    ).toEqual([])
    expect(
      findAreaErrors(
        { sections: [{ mostra_block_type: "card_grid" }] },
        { mode: DocumentSchemaMode.PUBLISH, partial: true }
      )
    ).toEqual([{ path: "sections.0.title", message: "Required" }])
  })
})

describe("buildDocumentSchema, on blocks at any depth", () => {
  it("refuses a block's link at any depth, at its path", () => {
    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [
            {
              mostra_block_type: "card_grid",
              title: "Chop",
              items: [
                { mostra_block_type: "card", title: "javascript:alert(1)" },
              ],
            },
          ],
        },
        {},
        (config) => {
          config.blocks!.find(({ slug }) => slug === "card")!.fields!.title = {
            type: FieldType.URL,
            label: "Link",
          }
        }
      )
    ).toEqual([
      {
        path: "sections.0.items.0.title",
        message:
          "Use a link starting with http://, https://, mailto:, tel: or /",
      },
    ])
  })

  it("refuses a control character in a block's field at any depth, at its path", () => {
    expect(
      findAreaErrors({
        notes: "Simmer",
        sections: [
          {
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [{ mostra_block_type: "card", title: "Sharp\u0000" }],
          },
        ],
      })
    ).toEqual([
      { path: "sections.0.items.0.title", message: CONTROL_CHARACTERS_MESSAGE },
    ])
  })

  it("accepts a card and a card grid in a card grid's items, in any order, an area left out included", () => {
    expect(
      findAreaErrors({
        notes: "Simmer",
        sections: [
          {
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [
              { mostra_block_type: "card_grid", title: "Halve" },
              {
                id: "tcard_1",
                mostra_block_type: "card",
                title: "Sharp knife",
              },
            ],
          },
          { mostra_block_type: "card_grid", title: "Cook" },
        ],
      })
    ).toEqual([])
  })

  it("refuses a type the area does not list with values, and accepts it as its id and type", () => {
    /**
     * Validates a post with an image with text in its card grid's items, which do not allow one.
     *
     * @param imageText - The image with text.
     * @returns The errors, empty when the document is valid.
     */
    const findImageTextErrors = (imageText: Record<string, unknown>) =>
      findAreaErrors({
        notes: "Simmer",
        sections: [{ mostra_block_type: "card_grid", items: [imageText] }],
      })

    expect(
      listPaths(
        findImageTextErrors({ mostra_block_type: "image_text", body: HOT })
      )
    ).toEqual(["sections.0.items.0.id", "sections.0.items.0.body"])
    expect(
      findImageTextErrors({ id: "timgtx_1", mostra_block_type: "image_text" })
    ).toEqual([])
  })

  it("requires a card's title to publish, at its path", () => {
    const errors = findAreaErrors(
      {
        title: "Soup",
        notes: "Simmer",
        sections: [
          {
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [
              { mostra_block_type: "card", title: "Sharp" },
              { mostra_block_type: "card" },
            ],
          },
        ],
      },
      { mode: DocumentSchemaMode.PUBLISH }
    )

    expect(listPaths(errors)).toEqual(["sections.0.items.1.title"])
  })

  it("checks a block area's minRows and maxRows at a publish only", () => {
    /**
     * Sets how many blocks the card grid's area takes.
     *
     * @param config - The config, changed in place.
     */
    const pushAreaLimits = (config: Config) => {
      config.blocks![0].areas!.items.minRows = 1
      config.blocks![0].areas!.items.maxRows = 1
    }
    /**
     * Builds a post of one card grid with cards.
     *
     * @param items - The card grid's items.
     * @returns The post.
     */
    const buildDocument = (items: unknown[]) => ({
      title: "Soup",
      notes: "Simmer",
      sections: [{ mostra_block_type: "card_grid", title: "Chop", items }],
    })
    const twoCards = [
      { mostra_block_type: "card", title: "Sharp" },
      { mostra_block_type: "card", title: "Hot" },
    ]

    expect(findAreaErrors(buildDocument([]), {}, pushAreaLimits)).toEqual([])
    expect(
      findAreaErrors(
        buildDocument([]),
        { mode: DocumentSchemaMode.PUBLISH },
        pushAreaLimits
      )
    ).toEqual([{ path: "sections.0.items", message: "Add at least 1 block" }])
    expect(
      findAreaErrors(
        buildDocument(twoCards),
        { mode: DocumentSchemaMode.PUBLISH },
        pushAreaLimits
      )
    ).toEqual([{ path: "sections.0.items", message: "Keep at most 1 block" }])
  })

  it("refuses a block nested past maxDepth, at the area that goes too deep", () => {
    /**
     * Sets that the areas nest two levels deep.
     *
     * @param config - The config, changed in place.
     */
    const pushMaxDepth = (config: Config) => {
      config.maxDepth = 2
    }

    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [
            {
              mostra_block_type: "card_grid",
              items: [{ mostra_block_type: "card_grid", items: [] }],
            },
          ],
        },
        {},
        pushMaxDepth
      )
    ).toEqual([])
    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [
            {
              mostra_block_type: "card_grid",
              items: [
                {
                  mostra_block_type: "card_grid",
                  items: [{ mostra_block_type: "card", title: "Too deep" }],
                },
              ],
            },
          ],
        },
        {},
        pushMaxDepth
      )
    ).toEqual([
      {
        path: "sections.0.items.0.items",
        message: "Blocks cannot be nested this deep",
      },
    ])
  })

  it("answers a text sent in place of an area past maxDepth once, as not a list", () => {
    /**
     * Sets that the areas nest two levels deep.
     *
     * @param config - The config, changed in place.
     */
    const pushMaxDepth = (config: Config) => {
      config.maxDepth = 2
    }

    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [
            {
              mostra_block_type: "card_grid",
              items: [{ mostra_block_type: "card_grid", items: "Too deep" }],
            },
          ],
        },
        {},
        pushMaxDepth
      )
    ).toEqual([
      {
        path: "sections.0.items.0.items",
        message: "Invalid input: expected array, received string",
      },
    ])
  })

  it("checks only the document's own areas when maxDepth is left out", () => {
    const config = buildTestConfig()
    const registry = prepareRegistry(config)
    const result = buildDocumentSchema(
      z,
      {
        ...registry.collections.post,
        blocks: Object.values(registry.blocks),
      },
      { mode: DocumentSchemaMode.SHAPE }
    ).safeParse({
      notes: "Simmer",
      sections: [
        {
          mostra_block_type: "card_grid",
          items: [{ mostra_block_type: "card" }],
        },
      ],
    })

    expect(
      result.success ? [] : listPaths(buildDocumentErrors(result.error.issues))
    ).toEqual(["sections.0.items"])
  })
})

describe("buildDocumentSchema, on a column that is not nullable", () => {
  const schemas = { fields: {}, model: {} }

  it("refuses an empty value that is sent, with and without schemas", () => {
    expect(findPostErrors({ notes: "Simmer", layout: null })).toEqual([
      { path: "layout", message: "Required" },
    ])
    expect(findSchemaErrors({ layout: null }, {})).toEqual([
      { path: "layout", message: "Required" },
    ])
    expect(
      findAreaErrors(
        { layout: null },
        { schemas, partial: true, beforeFill: true }
      )
    ).toEqual([{ path: "layout", message: "Required" }])
  })

  it("keeps the message of the field's own schema", () => {
    expect(
      findSchemaErrors(
        { layout: null },
        { layout: { save: z.string({ error: "Pick one" }) } }
      )
    ).toEqual([{ path: "layout", message: "Pick one" }])
  })

  it("takes an empty value on a nullable column, and a field that is left out", () => {
    expect(findSchemaErrors({ reading_time: null }, {})).toEqual([])
  })

  it("refuses it in an optional scope left empty too", () => {
    const scopes = [{ names: ["title", "layout"], optional: true as const }]
    const titleSchemas = {
      fields: { title: { save: z.string() } },
      model: {},
    }

    expect(
      findAreaErrors(
        { title: null, layout: null },
        { scopes, schemas: titleSchemas }
      )
    ).toEqual([{ path: "layout", message: "Required" }])
  })

  it("refuses it in a block, at its path", () => {
    const registry = prepareRegistry(buildTestConfig())
    const blocks = Object.values(registry.blocks).map((block) => ({
      ...block,
      fields: block.fields.map((field) => ({ ...field, nullable: false })),
    }))
    const result = buildDocumentSchema(
      z,
      { ...registry.collections.post, blocks },
      { mode: DocumentSchemaMode.SHAPE, partial: true }
    ).safeParse({ sections: [{ mostra_block_type: "card_grid", title: "" }] })

    expect(buildDocumentErrors(result.error?.issues ?? [])).toEqual([
      { path: "sections.0.title", message: "Required" },
    ])
  })
})

describe("buildDocumentSchema, before the server adds the defaults", () => {
  /**
   * Validates a post whose layout and switch are required by their schemas.
   *
   * @param document - The submitted document.
   * @param beforeFill - Whether the server has yet to add the defaults.
   * @returns The paths of the errors.
   */
  const listPathsBeforeFill = (
    document: Record<string, unknown>,
    beforeFill: boolean
  ) =>
    listPaths(
      findAreaErrors(document, {
        beforeFill,
        schemas: {
          fields: {
            layout: { save: z.string() },
            featured: { save: z.boolean() },
            notes: { save: z.string() },
          },
          model: {},
        },
      })
    )

  it("requires no field left out that gets a value, a switch among them", () => {
    expect(listPathsBeforeFill({ notes: "Simmer" }, true)).toEqual([])
    expect(listPathsBeforeFill({ notes: "Simmer" }, false)).toEqual([
      "featured",
      "layout",
    ])
  })

  it("requires one sent empty, and one left out without a default", () => {
    expect(listPathsBeforeFill({ layout: null }, true)).toEqual([
      "layout",
      "notes",
    ])
  })
})

describe("buildDocumentSchema, on the checked names", () => {
  it("checks the fields and areas it is given, and takes any value of the others", () => {
    const document = {
      title: "Soup",
      reading_time: "four",
      notes: "",
      sections: "none",
    }

    expect(findAreaErrors(document, { checkedNames: ["title"] })).toEqual([])
    expect(
      listPaths(
        findAreaErrors(document, { checkedNames: ["title", "reading_time"] })
      )
    ).toEqual(["reading_time"])
    expect(
      listPaths(
        findAreaErrors(document, { checkedNames: ["notes", "sections"] })
      )
    ).toEqual(["sections", "notes"])
  })

  it("takes a document without the other fields, and refuses an unknown key", () => {
    expect(
      findAreaErrors({ title: "Soup" }, { checkedNames: ["title"] })
    ).toEqual([])
    expect(
      findAreaErrors({ title: "Soup", nope: 1 }, { checkedNames: ["title"] })
    ).toEqual([{ path: "nope", message: "Unknown field" }])
  })

  it("checks a block of a checked area whole", () => {
    expect(
      listPaths(
        findAreaErrors(
          { sections: [{ mostra_block_type: "card_grid" }] },
          { checkedNames: ["sections"], mode: DocumentSchemaMode.PUBLISH }
        )
      )
    ).toEqual(["sections.0.title"])
  })

  describe("with an optional scope", () => {
    /**
     * Validates a post whose status, on a nullable column, is required at every save.
     *
     * @param document - The submitted document, its notes left out.
     * @param options - The schema's options.
     * @returns The paths of the errors.
     */
    const listPathsWithStatus = (
      document: Record<string, unknown>,
      options: Partial<DocumentSchemaOptions>
    ) =>
      listPaths(
        findAreaErrors({ notes: "Simmer", ...document }, options, (config) => {
          Object.assign(config.collections[0].fields!.status, {
            serverValidation: z.string(),
          })
        })
      )

    it("takes it empty or complete, a switch that is off as empty", () => {
      const scopes = [
        { names: ["status", "featured", "keywords"], optional: true as const },
      ]

      expect(
        listPathsWithStatus(
          { status: null, featured: false, keywords: [] },
          { scopes }
        )
      ).toEqual([])
      expect(
        listPathsWithStatus({ status: "reviewed", featured: true }, { scopes })
      ).toEqual([])
      expect(
        listPathsWithStatus({ status: null, featured: true }, { scopes })
      ).toEqual(["status"])
    })

    it("takes its emptied fields in a body that leaves the others out", () => {
      const options = {
        scopes: [
          { names: ["status", "reading_time"], optional: true as const },
        ],
        partial: true,
        beforeFill: true,
      }

      expect(listPathsWithStatus({ status: null }, options)).toEqual([])
      expect(
        listPathsWithStatus({ status: null, reading_time: 2 }, options)
      ).toEqual(["status"])
    })

    it("requires a field of a scope that is not optional, and checks the types of an empty one", () => {
      expect(
        listPathsWithStatus(
          { status: null },
          { scopes: [{ names: ["status"] }] }
        )
      ).toEqual(["status"])
      expect(
        listPathsWithStatus(
          { status: [] },
          { scopes: [{ names: ["status"], optional: true }] }
        )
      ).toEqual(["status"])
    })
  })

  it("checks nothing but the keys when no name is given", () => {
    expect(
      findAreaErrors({ reading_time: "four" }, { checkedNames: [] })
    ).toEqual([])
  })

  describe("with a rule over several fields", () => {
    /**
     * Validates a document by a rule whose one issue is at the notes.
     *
     * @param singleton - Whether the collection is a singleton.
     * @param checkedNames - The names to check.
     * @returns The errors.
     */
    const findRuleErrors = (singleton: boolean, checkedNames: string[]) =>
      findAreaErrors(
        { title: "Soup" },
        {
          checkedNames,
          schemas: {
            fields: {},
            model: {
              save: z
                .object({ title: z.string(), notes: z.string().nullable() })
                .refine(({ notes }) => notes !== null, {
                  path: ["notes"],
                  message: "Write the notes",
                }),
            },
          },
        },
        (config) => {
          const [postConfig] = config.collections
          postConfig.drafts = false
          postConfig.admin = { ...postConfig.admin, table: undefined }
          Object.assign(postConfig, singleton && { singleton })
          Object.assign(postConfig.admin, singleton && { edit: EditMode.PAGE })
        }
      )

    it("runs it on every field, an unchecked one included", () => {
      expect(findRuleErrors(true, ["title", "notes"])).toEqual([
        { path: "notes", message: "Write the notes" },
      ])
    })

    it("leaves its issue at an unchecked field out in a singleton alone", () => {
      expect(findRuleErrors(true, ["title"])).toEqual([])
      expect(findRuleErrors(false, ["title"])).toEqual([
        { path: "notes", message: "Write the notes" },
      ])
    })
  })
})
