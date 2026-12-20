import { buildTestConfig } from "../../__tests__/fixtures"
import { prepareRegistry } from "../../registry/definition/prepare-registry"
import { listRelatedCacheTags } from "../list-related-cache-tags"

const { collections } = prepareRegistry(buildTestConfig())

describe("listRelatedCacheTags", () => {
  it("lists the tag of every collection with a relation to the one written, itself included", () => {
    expect(listRelatedCacheTags(collections, "recipe").sort()).toEqual(
      ["TestRecipe:list:*", "TestSettings:list:*", "TestTag:list:*"].sort()
    )
  })

  it("lists the tag of the collection on the other side of a many to many relation", () => {
    expect(listRelatedCacheTags(collections, "tag")).toEqual([
      "TestRecipe:list:*",
    ])
  })

  it("lists nothing for a collection no relation points at", () => {
    expect(listRelatedCacheTags(collections, "faq")).toEqual([])
  })
})
