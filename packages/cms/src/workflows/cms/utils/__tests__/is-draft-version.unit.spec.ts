import { isDraftVersion } from "../is-draft-version"
import { DocumentStatus } from "../../../../lib/collection"

describe("isDraftVersion", () => {
  it("answers yes for a draft", () => {
    expect(isDraftVersion({ status: DocumentStatus.DRAFT })).toBe(true)
  })

  it("answers no for a published version", () => {
    expect(isDraftVersion({ status: DocumentStatus.PUBLISHED })).toBe(false)
  })

  it("answers no for a stream without versions", () => {
    expect(isDraftVersion(undefined)).toBe(false)
    expect(isDraftVersion(null)).toBe(false)
  })
})
