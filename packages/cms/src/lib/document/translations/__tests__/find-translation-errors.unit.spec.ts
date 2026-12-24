import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../__tests__/fixtures"
import type { CollectionConfig } from "../../../config/admin-shared"
import type { Registry } from "../../../registry"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { DocumentSchemaMode } from "../../admin-shared/constants/document-schema-mode"
import { findTranslationErrors } from "../find-translation-errors"

describe("findTranslationErrors", () => {
  const registry = prepareRegistry(buildTestConfig())
  const document = {
    id: "tpost_1",
    title: "Soup",
    sections: [{ id: "timgtx_1", mostra_block_type: "image_text", body: null }],
  }
  const rows = [
    { id: "tpost_1", reference: "test_post" },
    { id: "timgtx_1", reference: "test_image_text" },
  ]
  const translatable = { test_post: ["title"], test_image_text: ["body"] }

  /**
   * Finds the errors of the given translations of the document.
   *
   * @param translations - The translations a save sends.
   * @param mode - Which of the host's rules run, those of a save by default.
   * @param postRegistry - The registry whose post collection is checked.
   * @returns The errors.
   */
  const findErrors = (
    translations: Record<string, Record<string, unknown>>,
    mode: DocumentSchemaMode = DocumentSchemaMode.SHAPE,
    postRegistry: Registry = registry
  ) =>
    findTranslationErrors({
      registry: postRegistry,
      collection: postRegistry.collections.post,
      document,
      rowReferences: rows,
      translatableFields: translatable,
      translations,
      mode,
    })

  /**
   * Builds the registry of the test config with the post collection changed.
   *
   * @param change - Changes the post collection's config in place.
   * @returns The registry.
   */
  const buildPostRegistry = (change: (post: CollectionConfig) => void) => {
    const config = buildTestConfig()
    const postConfig = config.collections.find(({ slug }) => slug === "post")!

    change(postConfig)

    return prepareRegistry(config)
  }

  it("lets a translation of a translatable field with a filled original through", () => {
    expect(findErrors({ tpost_1: { title: "Suppe" } })).toEqual([])
  })

  it("refuses a row that is not the document's", () => {
    expect(findErrors({ tgone_1: { title: "Weg" } })).toEqual([
      {
        path: "mostra_translations.tgone_1",
        message: "Not part of this document",
      },
    ])
  })

  it("refuses a field that cannot be translated", () => {
    expect(findErrors({ tpost_1: { slug: "suppe" } })).toEqual([
      {
        path: "mostra_translations.tpost_1.slug",
        message: "This field cannot be translated",
      },
    ])
  })

  it("refuses a value its field's schema refuses", () => {
    const [error] = findErrors({ tpost_1: { title: 42 } })

    expect(error.path).toBe("mostra_translations.tpost_1.title")
  })

  it("refuses a translation of a field whose original is empty, but lets it be cleared", () => {
    const filled = {
      root: {
        type: "root",
        children: [
          { type: "paragraph", children: [{ type: "text", text: "Hallo" }] },
        ],
      },
    }

    expect(findErrors({ timgtx_1: { body: filled } })).toEqual([
      {
        path: "mostra_translations.timgtx_1.body",
        message: "Fill it in the base language first",
      },
    ])
    expect(findErrors({ timgtx_1: { body: null } })).toEqual([])
  })

  it.each([
    ["a number", 42],
    ["an object that is not a document", {}],
    ["true", true],
    ["an empty list", []],
  ])(
    "refuses %s as a rich text value instead of clearing it",
    (_case, body) => {
      const [error] = findErrors({ timgtx_1: { body } })

      expect(error.path).toBe("mostra_translations.timgtx_1.body")
    }
  )

  it("refuses a rich text document with a node its field's features do not allow", () => {
    const body = {
      root: {
        type: "root",
        children: [
          {
            type: "youtube",
            children: [{ type: "text", text: "Hallo" }],
          },
        ],
      },
    }

    const [error] = findErrors({ timgtx_1: { body } })

    expect(error.path).toBe("mostra_translations.timgtx_1.body")
    expect(error.message).toBe(
      'Remove the "youtube" element: this field does not allow it'
    )
  })

  it("lets a rich text document without text clear the field", () => {
    const empty = { root: { type: "root", children: [] } }

    expect(findErrors({ timgtx_1: { body: empty } })).toEqual([])
  })

  it("refuses a value the host's rule of a save refuses", () => {
    expect(findErrors({ tpost_1: { title: "Ab" } })).toEqual([
      {
        path: "mostra_translations.tpost_1.title",
        message: "Use at least 3 characters",
      },
    ])
  })

  it("runs the host's rule of a publish at a publish only", () => {
    const strict = buildPostRegistry((postConfig) => {
      postConfig.fields!.title.serverPublishValidation = z
        .string()
        .max(5, "Use at most 5 characters")
    })

    expect(
      findErrors(
        { tpost_1: { title: "Bohnensuppe" } },
        DocumentSchemaMode.SHAPE,
        strict
      )
    ).toEqual([])
    expect(
      findErrors(
        { tpost_1: { title: "Bohnensuppe" } },
        DocumentSchemaMode.PUBLISH,
        strict
      )
    ).toEqual([
      {
        path: "mostra_translations.tpost_1.title",
        message: "Use at most 5 characters",
      },
    ])
  })

  it("runs the model's rule over the base values with the translated values in their place", () => {
    const ruled = buildPostRegistry((postConfig) => {
      postConfig.serverValidation = z
        .object({ title: z.string().nullable() })
        .refine(({ title }) => title !== "Verboten", {
          path: ["title"],
          message: "Pick another title",
        })
    })

    expect(
      findErrors(
        { tpost_1: { title: "Suppe" } },
        DocumentSchemaMode.SHAPE,
        ruled
      )
    ).toEqual([])
    expect(
      findErrors(
        { tpost_1: { title: "Verboten" } },
        DocumentSchemaMode.SHAPE,
        ruled
      )
    ).toEqual([
      {
        path: "mostra_translations.tpost_1.title",
        message: "Pick another title",
      },
    ])
  })

  it("leaves out an issue of the model's rule at a field the save does not translate", () => {
    const ruled = buildPostRegistry((postConfig) => {
      postConfig.serverValidation = z
        .object({ excerpt: z.string().nullable() })
        .refine(({ excerpt }) => excerpt !== null, {
          path: ["excerpt"],
          message: "Write the excerpt",
        })
    })

    expect(
      findErrors(
        { tpost_1: { title: "Suppe" } },
        DocumentSchemaMode.SHAPE,
        ruled
      )
    ).toEqual([])
  })
})
