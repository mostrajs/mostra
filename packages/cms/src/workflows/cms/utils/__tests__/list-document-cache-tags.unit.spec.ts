import { listDocumentCacheTags } from "../list-document-cache-tags"

describe("listDocumentCacheTags", () => {
  it("lists the collection's list tag for a read in the base language", () => {
    expect(listDocumentCacheTags({ key: "TestPost" }, undefined)).toEqual([
      "TestPost:list:*",
    ])
  })

  it("adds Medusa's translation list tag for a read in a language", () => {
    expect(listDocumentCacheTags({ key: "TestPost" }, "de-DE")).toEqual([
      "TestPost:list:*",
      "Translation:list:*",
    ])
  })
})
