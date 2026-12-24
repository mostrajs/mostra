import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { listRelationFilters } from "../list-relation-filters"

const { collections } = prepareRegistry(buildTestConfig())

/**
 * Lists the names of each relation's filterable fields.
 *
 * @param filters - The fields of each relation's filter.
 * @returns The names, by relation.
 */
const listNames = (filters: ReturnType<typeof listRelationFilters>) =>
  Object.fromEntries(
    Object.entries(filters).map(([relation, fields]) => [
      relation,
      fields.map(({ name }) => name).sort(),
    ])
  )

describe("listRelationFilters", () => {
  it("lists the target's filterable fields of each relation, without its key of a manyToMany", () => {
    expect(
      listNames(
        listRelationFilters(collections.post_tag.relations, collections)
      )
    ).toEqual({
      posts: [
        "featured",
        "keywords",
        "published_on",
        "related_post_id",
        "status",
      ],
    })
  })

  it("lists a relation whose target has no filterable field with none", () => {
    expect(
      listRelationFilters(collections.post.relations, collections).tags
    ).toEqual([])
  })

  it("leaves out a relation to a collection kept out of the store", () => {
    const keptOut = {
      ...collections,
      post_tag: { ...collections.post_tag, inStore: false },
    }

    expect(
      listRelationFilters(collections.post.relations, keptOut)
    ).not.toHaveProperty("tags")
  })
})
