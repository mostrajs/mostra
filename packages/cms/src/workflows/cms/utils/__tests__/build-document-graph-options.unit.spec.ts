import { buildDocumentGraphOptions } from "../build-document-graph-options"

describe("buildDocumentGraphOptions", () => {
  it("tags a cached read with the collection's list tag", () => {
    expect(
      buildDocumentGraphOptions({ key: "TestPost" }, { cached: true })
    ).toEqual({
      cache: {
        enable: true,
        tags: ["TestPost:list:*"],
        computeAutomaticTags: true,
      },
    })
  })

  it.each([false, undefined])("gives no option when cached is %s", (cached) => {
    expect(buildDocumentGraphOptions({ key: "TestPost" }, { cached })).toEqual(
      {}
    )
  })

  it("adds Medusa's translation list tag to a cached read in a language", () => {
    expect(
      buildDocumentGraphOptions(
        { key: "TestPost" },
        { cached: true, locale: "de-DE" }
      )
    ).toEqual({
      locale: "de-DE",
      cache: {
        enable: true,
        tags: ["TestPost:list:*", "Translation:list:*"],
        computeAutomaticTags: true,
      },
    })
  })

  it("passes the locale of a read of the database without a cache", () => {
    expect(
      buildDocumentGraphOptions({ key: "TestPost" }, { locale: "de-DE" })
    ).toEqual({
      locale: "de-DE",
    })
  })

  it("spells the locale as Medusa stores it", () => {
    expect(
      buildDocumentGraphOptions({ key: "TestPost" }, { locale: "de-de" })
    ).toEqual({
      locale: "de-DE",
    })
  })

  it("treats an empty locale as the base language", () => {
    expect(
      buildDocumentGraphOptions(
        { key: "TestPost" },
        { cached: true, locale: "" }
      )
    ).toEqual({
      cache: {
        enable: true,
        tags: ["TestPost:list:*"],
        computeAutomaticTags: true,
      },
    })
  })
})
