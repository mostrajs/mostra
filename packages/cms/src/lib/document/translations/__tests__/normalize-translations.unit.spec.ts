import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildRowModels } from "../build-row-models"
import { normalizeTranslations } from "../normalize-translations"

const DOCUMENT = {
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text: "Hallo" }] },
    ],
  },
}

describe("normalizeTranslations", () => {
  const registry = prepareRegistry(buildTestConfig())
  const rowModels = buildRowModels(registry, registry.collections.post, [
    { id: "tpost_1", reference: "test_post" },
    { id: "timgtx_1", reference: "test_image_text" },
  ])

  it("turns a stored rich text into its document and keeps any other value", () => {
    const translations = {
      tpost_1: { title: "Suppe" },
      timgtx_1: { body: JSON.stringify(DOCUMENT) },
    }

    expect(normalizeTranslations(translations, rowModels)).toEqual({
      tpost_1: { title: "Suppe" },
      timgtx_1: { body: DOCUMENT },
    })
  })

  it("leaves out an empty value, a field the model lacks, a row that is not the document's, and a row left empty", () => {
    const translations = {
      tpost_1: { title: "", unknown: "x" },
      timgtx_1: { body: null },
      tgone_1: { title: "Weg" },
    }

    expect(normalizeTranslations(translations, rowModels)).toEqual({})
  })
})
