import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { findTranslationErrors } from "../find-translation-errors"

describe("findTranslationErrors", () => {
  const registry = prepareRegistry(buildTestConfig())
  const post = registry.collections.post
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
   * @returns The errors.
   */
  const findErrors = (translations: Record<string, Record<string, unknown>>) =>
    findTranslationErrors({
      registry,
      collection: post,
      document,
      rows,
      translatable,
      translations,
    })

  it("lets a translation of a translatable field with a filled original through", () => {
    expect(findErrors({ tpost_1: { title: "Suppe" } })).toEqual([])
  })

  it("refuses a row that is not the document's", () => {
    expect(findErrors({ tgone_1: { title: "Weg" } })).toEqual([
      {
        path: "mostra_translations.tgone_1",
        message: "This is not a row of this document.",
      },
    ])
  })

  it("refuses a field that cannot be translated", () => {
    expect(findErrors({ tpost_1: { slug: "suppe" } })).toEqual([
      {
        path: "mostra_translations.tpost_1.slug",
        message: "This field cannot be translated.",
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
        message: "Fill it in the base language first.",
      },
    ])
    expect(findErrors({ timgtx_1: { body: null } })).toEqual([])
  })
})
