import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildTranslationWrites } from "../build-translation-writes"
import { mapRowFields } from "../map-row-fields"

const DOCUMENT = {
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text: "Hallo" }] },
    ],
  },
}

describe("buildTranslationWrites", () => {
  const registry = prepareRegistry(buildTestConfig())
  const rows = [
    { id: "tpost_1", reference: "test_post" },
    { id: "timgtx_1", reference: "test_image_text" },
  ]
  const rowFields = mapRowFields(registry, registry.collections.post, rows)

  it("creates a translation for a row with none, a rich text stored as its JSON", () => {
    const writes = buildTranslationWrites({
      rows,
      rowFields,
      live: {},
      writes: { timgtx_1: { body: DOCUMENT } },
      locale: "de-DE",
    })

    expect(writes).toEqual({
      create: [
        {
          reference_id: "timgtx_1",
          reference: "test_image_text",
          locale_code: "de-DE",
          translations: { body: JSON.stringify(DOCUMENT) },
        },
      ],
      update: [],
      delete: [],
    })
  })

  it("updates a live translation by field, keeping the fields the writes leave out", () => {
    const writes = buildTranslationWrites({
      rows,
      rowFields,
      live: {
        tpost_1: {
          id: "trans_1",
          translations: { title: "Suppe", excerpt: "Aus Medusa" },
        },
      },
      writes: { tpost_1: { title: "Eintopf" } },
      locale: "de-DE",
    })

    expect(writes.update).toEqual([
      {
        id: "trans_1",
        translations: { title: "Eintopf", excerpt: "Aus Medusa" },
      },
    ])
  })

  it("deletes a translation left with no field, and writes nothing that would not change", () => {
    const writes = buildTranslationWrites({
      rows,
      rowFields,
      live: {
        tpost_1: { id: "trans_1", translations: { title: "Suppe" } },
        timgtx_1: {
          id: "trans_2",
          translations: { body: JSON.stringify(DOCUMENT) },
        },
      },
      writes: { tpost_1: { title: "" }, timgtx_1: { body: DOCUMENT } },
      locale: "de-DE",
    })

    expect(writes).toEqual({ create: [], update: [], delete: ["trans_1"] })
  })

  it("drops a row that is not the document's", () => {
    const writes = buildTranslationWrites({
      rows,
      rowFields,
      live: {},
      writes: { tgone_1: { title: "Weg" } },
      locale: "de-DE",
    })

    expect(writes).toEqual({ create: [], update: [], delete: [] })
  })
})
