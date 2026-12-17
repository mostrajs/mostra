import { formatContentTypePath } from "../format-content-type-path"

describe("formatContentTypePath", () => {
  it("names a collection and a block type by its slug", () => {
    expect(formatContentTypePath("collection", "page")).toBe(
      'collection "page"'
    )
    expect(formatContentTypePath("block", "hero")).toBe('block "hero"')
  })
})
