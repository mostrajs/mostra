import { buildTestConfig } from "../../__tests__/fixtures"
import { prepareRegistry } from "../../registry/definition/prepare-registry"
import { listRelatedCacheTags } from "../list-related-cache-tags"

const { collections } = prepareRegistry(buildTestConfig())

describe("listRelatedCacheTags", () => {
  it("lists the tag of every collection with a relation to the one written, itself included", () => {
    expect(listRelatedCacheTags(collections, "post").sort()).toEqual(
      [
        "TestPost:list:*",
        "TestSiteSettings:list:*",
        "TestPostTag:list:*",
        "TestPostAuthor:list:*",
      ].sort()
    )
  })

  it("lists the tag of the collection on the other side of a many to many relation", () => {
    expect(listRelatedCacheTags(collections, "post_tag")).toEqual([
      "TestPost:list:*",
    ])
  })

  it("lists nothing for a collection no relation points at", () => {
    expect(listRelatedCacheTags(collections, "footer")).toEqual([])
  })
})
