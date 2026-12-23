import { buildDraftFields } from "../build-draft-fields"

describe("buildDraftFields", () => {
  it("adds a language draft's changed fields to those of the version it continues, once each", () => {
    expect(
      buildDraftFields({
        locale: "de-DE",
        status: "draft",
        previous: ["tpost_1.title", "tcard_1.title"],
        changed: ["tpost_1.title", "tpost_1.excerpt"],
      })
    ).toEqual(["tpost_1.title", "tcard_1.title", "tpost_1.excerpt"])
  })

  it("takes the changed fields alone for a version that starts a draft", () => {
    expect(
      buildDraftFields({
        locale: "de-DE",
        status: "draft",
        previous: [],
        changed: ["tpost_1.title"],
      })
    ).toEqual(["tpost_1.title"])
  })

  it.each([
    ["a published version of a language", "de-DE", "published"],
    ["a version of the base stream", null, "draft"],
  ] as const)("names none for %s", (_case, locale, status) => {
    expect(
      buildDraftFields({
        locale,
        status,
        previous: ["tpost_1.title"],
        changed: ["tpost_1.excerpt"],
      })
    ).toEqual([])
  })
})
