import { formatEntityName } from "../format-entity-name"

describe("formatEntityName", () => {
  it("names a model of two words in snake_case", () => {
    expect(formatEntityName("TestPost")).toBe("test_post")
  })

  it("lowers a model of one word", () => {
    expect(formatEntityName("Post")).toBe("post")
  })

  it("keeps an acronym in one word, as Medusa names it", () => {
    expect(formatEntityName("CmsURLBlock")).toBe("cms_urlblock")
  })
})
