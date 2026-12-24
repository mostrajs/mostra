import { formatCollectionCacheTag } from "../format-collection-cache-tag"

describe("formatCollectionCacheTag", () => {
  it("tags every cached read of the collection's model under its key", () => {
    expect(formatCollectionCacheTag({ key: "TestPost" })).toBe(
      "TestPost:list:*"
    )
  })
})
