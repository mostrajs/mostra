import type { RegistryRoute } from "../../../../../../lib/registry/admin-shared/types/route"
import { findTableCollectionSlug } from "../find-table-collection-slug"

/**
 * Builds a route as far as the util reads it.
 *
 * @param entries - Its entries, by collection and key.
 * @returns The route.
 */
const buildRoute = (
  entries: [string, string][]
): Pick<RegistryRoute<string>, "collections"> => ({
  collections: entries.map(([collection, key]) => ({ collection, key })),
})

const collections = [
  { slug: "post_tag", singleton: false },
  { slug: "post", singleton: false },
  { slug: "site_settings", singleton: true },
]

describe("findTableCollectionSlug", () => {
  it("finds a list on the route by its entry's key", () => {
    const route = buildRoute([
      ["post_tag", "post_tag"],
      ["post", "articles"],
    ])

    expect(findTableCollectionSlug(route, collections, "post_tag")).toBe(
      "post_tag"
    )
    expect(findTableCollectionSlug(route, collections, "articles")).toBe("post")
  })

  it("finds nothing for a key the page has no table under, a singleton's and a list's slug under another key included", () => {
    const route = buildRoute([
      ["site_settings", "site_settings"],
      ["post", "articles"],
    ])

    expect(
      findTableCollectionSlug(route, collections, "site_settings")
    ).toBeUndefined()
    expect(findTableCollectionSlug(route, collections, "post")).toBeUndefined()
    expect(findTableCollectionSlug(route, collections, "nope")).toBeUndefined()
  })
})
