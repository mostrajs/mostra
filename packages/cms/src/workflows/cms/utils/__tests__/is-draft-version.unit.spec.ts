import { isDraftVersion } from "../is-draft-version"

describe("isDraftVersion", () => {
  it("answers yes for a draft", () => {
    expect(isDraftVersion({ status: "draft" })).toBe(true)
  })

  it("answers no for a published version", () => {
    expect(isDraftVersion({ status: "published" })).toBe(false)
  })

  it("answers no for a stream without versions", () => {
    expect(isDraftVersion(undefined)).toBe(false)
    expect(isDraftVersion(null)).toBe(false)
  })
})
