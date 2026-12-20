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
import type { DocumentSchemaMode } from "../../types/document-schema"
import type { FieldSchemas } from "../../../../field/admin-shared/types/field-schemas"

/** A callout's body: a rich text document of one paragraph. */
const HOT = {
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text: "Hot" }] },
    ],
  },
}

// The schema reads a collection's fields only.
const { fields } = prepareRegistry(buildTestConfig()).collections.recipe
const recipe = { fields }

/**
 * Validates a document of the test recipe collection.
 *
 * @param document - The submitted document.
 * @param mode - The schema's mode, `shape` by default.
 * @returns The errors, empty when the document is valid.
 */
const findRecipeErrors = (
  document: unknown,
  mode: DocumentSchemaMode = "shape"
): DocumentError[] => {
  const result = buildDocumentSchema(z, recipe, { mode }).safeParse(document)

  return result.success ? [] : buildDocumentErrors(result.error.issues)
}

/**
 * Validates a document of the test recipe collection with schemas, as the server does.
 *
 * @param document - The submitted document.
 * @param fieldSchemas - Per field, its schemas.
 * @param mode - The schema's mode, `shape` by default.
 * @returns The errors, empty when the document is valid.
 */
const findSchemaErrors = (
  document: unknown,
  fieldSchemas: Record<string, FieldSchemas>,
  mode: DocumentSchemaMode = "shape"
): DocumentError[] => {
  const result = buildDocumentSchema(z, recipe, {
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
            kind: "relationship",
            label: "Target",
            searchable: false,
            nullable: true,
            relationTo: "recipe",
          },
        ],
      },
      { mode: "shape" }
    )

    expect(schema.safeParse({ target_id: "trec_1" }).success).toBe(true)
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
            kind: "relationship",
            label: "Tags",
            searchable: false,
            nullable: true,
            relationTo: "tag",
            multiple: true,
          },
        ],
      },
      { mode: "shape" }
    )

    expect(schema.safeParse({ tag_ids: ["ttag_1", "ttag_2"] }).success).toBe(
      true
    )
    expect(schema.safeParse({ tag_ids: [] }).success).toBe(true)
    expect(schema.safeParse({ tag_ids: "ttag_1" }).success).toBe(false)
    expect(schema.safeParse({ tag_ids: ["ttag_1", ""] }).success).toBe(false)
    expect(schema.safeParse({ tag_ids: ["ttag_1", "ttag_1"] }).success).toBe(
      false
    )
  })

  it("accepts a document with every field kind of the collection", () => {
    expect(
      findRecipeErrors({
        title: "Soup",
        slug: "tomato-soup",
        servings: 4,
        vegan: true,
        cooked_at: "2026-11-08T10:00:00.000Z",
        difficulty: "hard",
        labels: ["red", "warm"],
        cover: "asset_1",
        notes: "Simmer",
      })
    ).toEqual([])
  })

  it.each([
    ["title", 1],
    ["slug", "Tomato Soup"],
    ["servings", "four"],
    ["vegan", "yes"],
    ["cooked_at", "yesterday"],
    ["difficulty", "medium"],
    ["labels", "red"],
    ["cover", 7],
    ["cover", ["a.jpg"]],
    ["gallery", "a.png"],
  ])("refuses a wrong value of %s", (name, value) => {
    expect(
      listPaths(findRecipeErrors({ notes: "Simmer", [name]: value }))
    ).toEqual([name])
  })

  it("refuses a file of a media list that is not a text, at its place", () => {
    expect(
      listPaths(findRecipeErrors({ notes: "Simmer", gallery: [7] }))
    ).toEqual(["gallery.0"])
  })

  it("accepts one file as a text and several as a list of texts", () => {
    expect(
      findRecipeErrors({
        notes: "Simmer",
        cover: "a.jpg",
        gallery: ["b.png", "c.pdf"],
      })
    ).toEqual([])
  })

  it("refuses more files than a media field's max", () => {
    expect(
      findRecipeErrors({
        notes: "Simmer",
        gallery: ["a.png", "b.png", "c.png", "d.png"],
      })
    ).toEqual([{ path: "gallery", message: "Keep at most 3 files" }])
  })

  it("accepts null for an optional field", () => {
    expect(findRecipeErrors({ notes: "Simmer", servings: null })).toEqual([])
  })

  describe("with comboboxes", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: "combobox",
      label: "Cover",
      options: { hook: "covers" },
    }
    config.collections[0].fields!.difficulty = {
      type: "combobox",
      label: "Difficulty",
      options: [
        { value: "easy", label: "Easy" },
        { value: "hard", label: "Hard" },
      ],
      defaultValue: "easy",
    }
    const comboboxRecipe = {
      fields: prepareRegistry(config).collections.recipe.fields,
    }

    /**
     * Validates a document of the recipe collection whose cover takes its options from a hook and whose
     * difficulty lists them.
     *
     * @param document - The submitted document.
     * @returns The errors, empty when the document is valid.
     */
    const findComboboxErrors = (document: unknown): DocumentError[] => {
      const result = buildDocumentSchema(z, comboboxRecipe, {
        mode: "shape",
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
        listPaths(findComboboxErrors({ notes: "Simmer", difficulty: "medium" }))
      ).toEqual(["difficulty"])
    })
  })

  describe("with comboboxes of several values", () => {
    const config = buildTestConfig()
    config.collections[0].fields!.labels = {
      type: "combobox",
      label: "Labels",
      multiple: true,
      max: 2,
      options: { hook: "labels" },
    }
    config.collections[0].fields!.gallery = {
      type: "combobox",
      label: "Gallery",
      multiple: true,
      options: [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ],
    }
    const multipleRecipe = {
      fields: prepareRegistry(config).collections.recipe.fields,
    }

    /**
     * Validates a document of the recipe collection whose labels come from a hook, at most two, and
     * whose gallery lists its options.
     *
     * @param document - The submitted document.
     * @returns The errors, empty when the document is valid.
     */
    const findMultipleErrors = (document: unknown): DocumentError[] => {
      const result = buildDocumentSchema(z, multipleRecipe, {
        mode: "shape",
      }).safeParse(document)

      return result.success ? [] : buildDocumentErrors(result.error.issues)
    }

    it("accepts texts from a hook up to max, and listed values", () => {
      expect(
        findMultipleErrors({
          notes: "Simmer",
          labels: ["prod_1", "prod_2"],
          gallery: ["a", "b"],
        })
      ).toEqual([])
    })

    it("refuses more values than max with one message", () => {
      expect(
        findMultipleErrors({ notes: "Simmer", labels: ["1", "2", "3"] })
      ).toEqual([{ path: "labels", message: "Choose at most 2 options" }])
    })

    it("refuses a text in place of a list once, as a wrong type", () => {
      expect(
        listPaths(findMultipleErrors({ notes: "Simmer", labels: "prod_1" }))
      ).toEqual(["labels"])
    })

    it("refuses a listed value the options do not hold, at its place", () => {
      expect(
        listPaths(findMultipleErrors({ notes: "Simmer", gallery: ["a", "c"] }))
      ).toEqual(["gallery.1"])
    })
  })

  it("refuses unknown keys, system and CMS columns among them", () => {
    expect(
      findRecipeErrors({
        notes: "Simmer",
        id: "trec_1",
        mostra_status: "published",
      })
    ).toEqual([
      { path: "id", message: "Unknown field" },
      { path: "mostra_status", message: "Unknown field" },
    ])
  })

  it("refuses a column the config lists as no field as unknown", () => {
    const withoutServings: typeof recipe = {
      ...recipe,
      fields: recipe.fields.filter(({ name }) => name !== "servings"),
    }
    const result = buildDocumentSchema(z, withoutServings, {
      mode: "shape",
    }).safeParse({ notes: "Simmer", servings: 2 })

    expect(result.success).toBe(false)
  })

  it("requires a field that is always required in every mode", () => {
    expect(findRecipeErrors({ title: "Soup" })).toEqual([
      { path: "notes", message: "Required" },
    ])
  })

  it("requires the publish fields only at publish, an empty text included", () => {
    expect(findRecipeErrors({ notes: "Simmer" })).toEqual([])
    expect(findRecipeErrors({ notes: "Simmer", title: "" }, "publish")).toEqual(
      [{ path: "title", message: "Required" }]
    )
  })

  it("requires a field filled from its source only once it is filled", () => {
    const withSlug: typeof recipe = {
      ...recipe,
      fields: recipe.fields.map((field) =>
        field.name === "slug" ? { ...field, required: "always" } : field
      ),
    }
    /**
     * Validates a recipe whose slug is required at every save.
     *
     * @param beforeFill - Whether the server has yet to fill the slug.
     * @returns The paths of the errors.
     */
    const listSlugPaths = (beforeFill: boolean) =>
      listPaths(
        buildDocumentErrors(
          buildDocumentSchema(z, withSlug, {
            mode: "shape",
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
        buildDocumentSchema(z, recipe, {
          mode: "shape",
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
    expect(findSchemaErrors({ notes: "Simmer", servings: null }, {})).toEqual(
      []
    )
  })

  it("runs the schema of a publish at a publish only", () => {
    const schemas = { title: { publish: z.string() } }

    expect(findSchemaErrors({ title: "" }, schemas)).toEqual([])
    expect(findSchemaErrors({ title: "" }, schemas, "publish")).toEqual([
      { path: "title", message: "Required" },
    ])
  })

  it("refuses an empty list its schema needs", () => {
    expect(
      findSchemaErrors(
        { notes: "Simmer", labels: [] },
        { labels: { save: z.array(z.string()) } }
      )
    ).toEqual([{ path: "labels", message: "Required" }])
  })

  it("hands a date to its schema as its ISO text", () => {
    const schemas = { cooked_at: { save: z.string().startsWith("2026") } }

    expect(
      findSchemaErrors(
        { notes: "Simmer", cooked_at: new Date("2026-11-08T10:00:00.000Z") },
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
    expect(findRecipeErrors({ title: "Soup", notes: "" })).toEqual([
      { path: "notes", message: "Required" },
    ])
    expect(findRecipeErrors({ notes: "Simmer" }, "publish")).toEqual([
      { path: "title", message: "Required" },
    ])
  })

  it("reports a missing value next to the type errors", () => {
    expect(listPaths(findRecipeErrors({ servings: "four" }))).toEqual([
      "servings",
      "notes",
    ])
  })

  it("refuses a body that is not an object", () => {
    expect(listPaths(findRecipeErrors("soup"))).toEqual([""])
  })

  it("refuses a list with one error, none for the fields it cannot have", () => {
    expect(listPaths(findRecipeErrors([]))).toEqual([""])
  })
})

/**
 * Validates a recipe with its areas, as the server will check it.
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
      ...registry.collections.recipe,
      blocks: Object.values(registry.blocks),
      maxDepth: registry.maxDepth,
    },
    { mode: "shape", ...options }
  ).safeParse(document)

  return result.success ? [] : buildDocumentErrors(result.error.issues)
}

describe("buildDocumentSchema, on control characters", () => {
  it("refuses one in a text, a list's item and a media value, at each path", () => {
    expect(
      findRecipeErrors({
        notes: "Simmer",
        title: "Soup\u0000",
        labels: ["hot", "spicy\u001b"],
        cover: "file_01\u0000",
        gallery: ["file_02", "file_03\u007f"],
      })
    ).toEqual([
      { path: "title", message: CONTROL_CHARACTERS_MESSAGE },
      { path: "labels.1", message: CONTROL_CHARACTERS_MESSAGE },
      { path: "cover", message: CONTROL_CHARACTERS_MESSAGE },
      { path: "gallery.1", message: CONTROL_CHARACTERS_MESSAGE },
    ])
  })

  it("keeps a textarea's line breaks and tabs, and refuses them in a one-line text", () => {
    expect(findRecipeErrors({ notes: "Chop\r\n\tthen simmer" })).toEqual([])
    expect(
      listPaths(
        findRecipeErrors({ notes: "Simmer", title: "Soup\nof the day" })
      )
    ).toEqual(["title"])
  })

  it("takes a text with markup and symbols as it is", () => {
    expect(
      findRecipeErrors({ notes: "a < b & <b>c</b>", title: "Zupa – gorąca ✓" })
    ).toEqual([])
  })
})

describe("buildDocumentSchema, on links", () => {
  const REFUSED =
    "Use a link starting with http://, https://, mailto:, tel: or /"

  /**
   * Validates a recipe whose cover, a text column, is a `url` field.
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
      type: "url",
      label: "Link",
      ...(linkPolicy && { linkPolicy }),
    }
    const result = buildDocumentSchema(
      z,
      { fields: prepareRegistry(config).collections.recipe.fields },
      { mode: "shape" }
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
   * Validates a recipe whose cover, a text column, is a `richtext` field, with its schemas, as the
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
      type: "richtext",
      label: "Body",
      ...field,
    }
    const { fields, schemas } = prepareRegistry(config).collections.recipe
    const result = buildDocumentSchema(
      z,
      { fields },
      { mode: "shape", schemas }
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
      type: "richtext",
      label: "Body",
      serverValidation: z.looseObject({}),
    }
    const { fields } = prepareRegistry(config).collections.recipe
    const result = buildDocumentSchema(
      z,
      { fields },
      { mode: "shape" }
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
              mostra_block_type: "callout",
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
          config.blocks!.find(({ slug }) => slug === "callout")!.fields!.body =
            { type: "richtext", label: "Body" }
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
          { mostra_block_type: "step", heading: "Chop" },
          { id: "tcall_1", mostra_block_type: "callout", body: HOT },
          { mostra_block_type: "step", heading: null },
        ],
      })
    ).toEqual([])
  })

  it("accepts a type the area does not allow only as its id and type", () => {
    /**
     * Sets steps as the only type the recipe's area allows.
     *
     * @param config - The config, changed in place.
     */
    const pushStepsOnly = (config: Config) => {
      config.collections[0].areas!.sections.blocks = ["step"]
    }

    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [{ id: "tcall_1", mostra_block_type: "callout" }],
        },
        {},
        pushStepsOnly
      )
    ).toEqual([])
    expect(
      findAreaErrors(
        {
          notes: "Simmer",
          sections: [
            { id: "tcall_1", mostra_block_type: "callout", body: HOT },
            { mostra_block_type: "banner" },
          ],
        },
        {},
        pushStepsOnly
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
            { heading: "Chop" },
            { mostra_block_type: "step", nope: 1 },
          ],
        })
      )
    ).toEqual(["sections.0.mostra_block_type", "sections.1.nope"])
  })

  it("requires a block's publish fields at their path only at publish", () => {
    const document = {
      title: "Soup",
      notes: "Simmer",
      sections: [{ mostra_block_type: "step" }],
    }

    expect(findAreaErrors(document)).toEqual([])
    expect(findAreaErrors(document, { mode: "publish" })).toEqual([
      { path: "sections.0.heading", message: "Required" },
    ])
  })

  it("checks an area's minRows and maxRows only at publish", () => {
    /**
     * Sets how many blocks the recipe's area takes.
     *
     * @param config - The config, changed in place.
     */
    const pushAreaLimits = (config: Config) => {
      config.collections[0].areas!.sections.minRows = 1
      config.collections[0].areas!.sections.maxRows = 2
    }
    const callout = { mostra_block_type: "callout", body: HOT }

    expect(
      findAreaErrors({ notes: "Simmer", sections: [] }, {}, pushAreaLimits)
    ).toEqual([])
    expect(
      findAreaErrors(
        { title: "Soup", notes: "Simmer", sections: [] },
        { mode: "publish" },
        pushAreaLimits
      )
    ).toEqual([{ path: "sections", message: "Add at least 1 block" }])
    expect(
      findAreaErrors(
        {
          title: "Soup",
          notes: "Simmer",
          sections: [callout, callout, callout],
        },
        { mode: "publish" },
        pushAreaLimits
      )
    ).toEqual([{ path: "sections", message: "Keep at most 2 blocks" }])
  })

  it("answers a text sent in place of an area with limits once, as not a list", () => {
    /**
     * Sets how many blocks the recipe's area takes.
     *
     * @param config - The config, changed in place.
     */
    const pushAreaLimits = (config: Config) => {
      config.collections[0].areas!.sections.minRows = 2
      config.collections[0].areas!.sections.maxRows = 3
    }
    /**
     * Validates a recipe whose area is the given text, at a publish.
     *
     * @param sections - The text sent in place of the area.
     * @returns The errors.
     */
    const findTextAreaErrors = (sections: string) =>
      findAreaErrors(
        { title: "Soup", notes: "Simmer", sections },
        { mode: "publish" },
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
          sections: [{ mostra_block_type: "step", heading: "Go" }],
        },
        {
          blockSchemas: {
            step: {
              fields: {
                heading: {
                  save: z.string().min(3, "Use at least 3 characters"),
                },
              },
              model: {},
            },
          },
        }
      )
    ).toEqual([
      { path: "sections.0.heading", message: "Use at least 3 characters" },
    ])
  })

  it("leaves an area key absent from a partial body unchecked, and checks a present one whole", () => {
    expect(
      findAreaErrors({ title: "Soup" }, { mode: "publish", partial: true })
    ).toEqual([])
    expect(
      findAreaErrors(
        { sections: [{ mostra_block_type: "step" }] },
        { mode: "publish", partial: true }
      )
    ).toEqual([{ path: "sections.0.heading", message: "Required" }])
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
              mostra_block_type: "step",
              heading: "Chop",
              tips: [{ mostra_block_type: "tip", text: "javascript:alert(1)" }],
            },
          ],
        },
        {},
        (config) => {
          config.blocks!.find(({ slug }) => slug === "tip")!.fields!.text = {
            type: "url",
            label: "Link",
          }
        }
      )
    ).toEqual([
      {
        path: "sections.0.tips.0.text",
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
            mostra_block_type: "step",
            heading: "Chop",
            tips: [{ mostra_block_type: "tip", text: "Sharp\u0000" }],
          },
        ],
      })
    ).toEqual([
      { path: "sections.0.tips.0.text", message: CONTROL_CHARACTERS_MESSAGE },
    ])
  })

  it("accepts a tip and a step in a step's tips, in any order, an area left out included", () => {
    expect(
      findAreaErrors({
        notes: "Simmer",
        sections: [
          {
            mostra_block_type: "step",
            heading: "Chop",
            tips: [
              { mostra_block_type: "step", heading: "Halve" },
              { id: "ttip_1", mostra_block_type: "tip", text: "Sharp knife" },
            ],
          },
          { mostra_block_type: "step", heading: "Cook" },
        ],
      })
    ).toEqual([])
  })

  it("refuses a type the area does not list with values, and accepts it as its id and type", () => {
    /**
     * Validates a recipe with a callout in its step's tips, which do not allow one.
     *
     * @param callout - The callout.
     * @returns The errors, empty when the document is valid.
     */
    const findCalloutErrors = (callout: Record<string, unknown>) =>
      findAreaErrors({
        notes: "Simmer",
        sections: [{ mostra_block_type: "step", tips: [callout] }],
      })

    expect(
      listPaths(findCalloutErrors({ mostra_block_type: "callout", body: HOT }))
    ).toEqual(["sections.0.tips.0.id", "sections.0.tips.0.body"])
    expect(
      findCalloutErrors({ id: "tcall_1", mostra_block_type: "callout" })
    ).toEqual([])
  })

  it("requires a tip's text to publish, at its path", () => {
    const errors = findAreaErrors(
      {
        title: "Soup",
        notes: "Simmer",
        sections: [
          {
            mostra_block_type: "step",
            heading: "Chop",
            tips: [
              { mostra_block_type: "tip", text: "Sharp" },
              { mostra_block_type: "tip" },
            ],
          },
        ],
      },
      { mode: "publish" }
    )

    expect(listPaths(errors)).toEqual(["sections.0.tips.1.text"])
  })

  it("checks a block area's minRows and maxRows at a publish only", () => {
    /**
     * Sets how many blocks the step's area takes.
     *
     * @param config - The config, changed in place.
     */
    const pushAreaLimits = (config: Config) => {
      config.blocks![0].areas!.tips.minRows = 1
      config.blocks![0].areas!.tips.maxRows = 1
    }
    /**
     * Builds a recipe of one step with tips.
     *
     * @param tips - The step's tips.
     * @returns The recipe.
     */
    const buildDocument = (tips: unknown[]) => ({
      title: "Soup",
      notes: "Simmer",
      sections: [{ mostra_block_type: "step", heading: "Chop", tips }],
    })
    const twoTips = [
      { mostra_block_type: "tip", text: "Sharp" },
      { mostra_block_type: "tip", text: "Hot" },
    ]

    expect(findAreaErrors(buildDocument([]), {}, pushAreaLimits)).toEqual([])
    expect(
      findAreaErrors(buildDocument([]), { mode: "publish" }, pushAreaLimits)
    ).toEqual([{ path: "sections.0.tips", message: "Add at least 1 block" }])
    expect(
      findAreaErrors(
        buildDocument(twoTips),
        { mode: "publish" },
        pushAreaLimits
      )
    ).toEqual([{ path: "sections.0.tips", message: "Keep at most 1 block" }])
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
              mostra_block_type: "step",
              tips: [{ mostra_block_type: "step", tips: [] }],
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
              mostra_block_type: "step",
              tips: [
                {
                  mostra_block_type: "step",
                  tips: [{ mostra_block_type: "tip", text: "Too deep" }],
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
        path: "sections.0.tips.0.tips",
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
              mostra_block_type: "step",
              tips: [{ mostra_block_type: "step", tips: "Too deep" }],
            },
          ],
        },
        {},
        pushMaxDepth
      )
    ).toEqual([
      {
        path: "sections.0.tips.0.tips",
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
        ...registry.collections.recipe,
        blocks: Object.values(registry.blocks),
      },
      { mode: "shape" }
    ).safeParse({
      notes: "Simmer",
      sections: [
        { mostra_block_type: "step", tips: [{ mostra_block_type: "tip" }] },
      ],
    })

    expect(
      result.success ? [] : listPaths(buildDocumentErrors(result.error.issues))
    ).toEqual(["sections.0.tips"])
  })
})

describe("buildDocumentSchema, on a column that is not nullable", () => {
  const schemas = { fields: {}, model: {} }

  it("refuses an empty value that is sent, with and without schemas", () => {
    expect(findRecipeErrors({ notes: "Simmer", difficulty: null })).toEqual([
      { path: "difficulty", message: "Required" },
    ])
    expect(findSchemaErrors({ difficulty: null }, {})).toEqual([
      { path: "difficulty", message: "Required" },
    ])
    expect(
      findAreaErrors(
        { difficulty: null },
        { schemas, partial: true, beforeFill: true }
      )
    ).toEqual([{ path: "difficulty", message: "Required" }])
  })

  it("keeps the message of the field's own schema", () => {
    expect(
      findSchemaErrors(
        { difficulty: null },
        { difficulty: { save: z.string({ error: "Pick one" }) } }
      )
    ).toEqual([{ path: "difficulty", message: "Pick one" }])
  })

  it("takes an empty value on a nullable column, and a field that is left out", () => {
    expect(findSchemaErrors({ servings: null }, {})).toEqual([])
  })

  it("refuses it in an optional scope left empty too", () => {
    const scopes = [{ names: ["title", "difficulty"], optional: true as const }]
    const titleSchemas = {
      fields: { title: { save: z.string() } },
      model: {},
    }

    expect(
      findAreaErrors(
        { title: null, difficulty: null },
        { scopes, schemas: titleSchemas }
      )
    ).toEqual([{ path: "difficulty", message: "Required" }])
  })

  it("refuses it in a block, at its path", () => {
    const registry = prepareRegistry(buildTestConfig())
    const blocks = Object.values(registry.blocks).map((block) => ({
      ...block,
      fields: block.fields.map((field) => ({ ...field, nullable: false })),
    }))
    const result = buildDocumentSchema(
      z,
      { ...registry.collections.recipe, blocks },
      { mode: "shape", partial: true }
    ).safeParse({ sections: [{ mostra_block_type: "step", heading: "" }] })

    expect(buildDocumentErrors(result.error?.issues ?? [])).toEqual([
      { path: "sections.0.heading", message: "Required" },
    ])
  })
})

describe("buildDocumentSchema, before the server adds the defaults", () => {
  /**
   * Validates a recipe whose difficulty and switch are required by their schemas.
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
            difficulty: { save: z.string() },
            vegan: { save: z.boolean() },
            notes: { save: z.string() },
          },
          model: {},
        },
      })
    )

  it("requires no field left out that gets a value, a switch among them", () => {
    expect(listPathsBeforeFill({ notes: "Simmer" }, true)).toEqual([])
    expect(listPathsBeforeFill({ notes: "Simmer" }, false)).toEqual([
      "vegan",
      "difficulty",
    ])
  })

  it("requires one sent empty, and one left out without a default", () => {
    expect(listPathsBeforeFill({ difficulty: null }, true)).toEqual([
      "difficulty",
      "notes",
    ])
  })
})

describe("buildDocumentSchema, on the checked names", () => {
  it("checks the fields and areas it is given, and takes any value of the others", () => {
    const document = {
      title: "Soup",
      servings: "four",
      notes: "",
      sections: "none",
    }

    expect(findAreaErrors(document, { checked: ["title"] })).toEqual([])
    expect(
      listPaths(findAreaErrors(document, { checked: ["title", "servings"] }))
    ).toEqual(["servings"])
    expect(
      listPaths(findAreaErrors(document, { checked: ["notes", "sections"] }))
    ).toEqual(["sections", "notes"])
  })

  it("takes a document without the other fields, and refuses an unknown key", () => {
    expect(findAreaErrors({ title: "Soup" }, { checked: ["title"] })).toEqual(
      []
    )
    expect(
      findAreaErrors({ title: "Soup", nope: 1 }, { checked: ["title"] })
    ).toEqual([{ path: "nope", message: "Unknown field" }])
  })

  it("checks a block of a checked area whole", () => {
    expect(
      listPaths(
        findAreaErrors(
          { sections: [{ mostra_block_type: "step" }] },
          { checked: ["sections"], mode: "publish" }
        )
      )
    ).toEqual(["sections.0.heading"])
  })

  describe("with an optional scope", () => {
    /**
     * Validates a recipe whose status, on a nullable column, is required at every save.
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
        { names: ["status", "vegan", "labels"], optional: true as const },
      ]

      expect(
        listPathsWithStatus(
          { status: null, vegan: false, labels: [] },
          { scopes }
        )
      ).toEqual([])
      expect(
        listPathsWithStatus({ status: "tested", vegan: true }, { scopes })
      ).toEqual([])
      expect(
        listPathsWithStatus({ status: null, vegan: true }, { scopes })
      ).toEqual(["status"])
    })

    it("takes its emptied fields in a body that leaves the others out", () => {
      const options = {
        scopes: [{ names: ["status", "servings"], optional: true as const }],
        partial: true,
        beforeFill: true,
      }

      expect(listPathsWithStatus({ status: null }, options)).toEqual([])
      expect(
        listPathsWithStatus({ status: null, servings: 2 }, options)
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
    expect(findAreaErrors({ servings: "four" }, { checked: [] })).toEqual([])
  })

  describe("with a rule over several fields", () => {
    /**
     * Validates a document by a rule whose one issue is at the notes.
     *
     * @param singleton - Whether the collection is a singleton.
     * @param checked - The names to check.
     * @returns The errors.
     */
    const findRuleErrors = (singleton: boolean, checked: string[]) =>
      findAreaErrors(
        { title: "Soup" },
        {
          checked,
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
          const [recipeConfig] = config.collections
          recipeConfig.drafts = false
          recipeConfig.admin = { ...recipeConfig.admin, table: undefined }
          Object.assign(recipeConfig, singleton && { singleton })
          Object.assign(recipeConfig.admin, singleton && { edit: "page" })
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
