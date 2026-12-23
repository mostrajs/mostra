import { buildTranslationSnapshot } from "../build-translation-snapshot"

describe("buildTranslationSnapshot", () => {
  it("keeps the translations and names the fields they changed", () => {
    expect(
      buildTranslationSnapshot(
        { tpost_1: { title: "Eintopf" } },
        { tpost_1: { title: "Suppe" } }
      )
    ).toEqual({
      snapshot: { tpost_1: { title: "Eintopf" } },
      changed_fields: ["tpost_1.title"],
    })
  })

  it("names every field against an empty state", () => {
    expect(
      buildTranslationSnapshot({ tpost_1: { title: "Suppe" } }, {})
        .changed_fields
    ).toEqual(["tpost_1.title"])
  })

  it("names nothing without a state to compare with", () => {
    expect(
      buildTranslationSnapshot({ tpost_1: { title: "Suppe" } }, null)
        .changed_fields
    ).toEqual([])
  })
})
