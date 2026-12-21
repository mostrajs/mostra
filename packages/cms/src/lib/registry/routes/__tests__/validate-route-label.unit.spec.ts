import type { PlacedRoute } from "../../admin-shared/types/route"
import { validateRouteLabel } from "../validate-route-label"

const WHERE = 'admin "routes" route "content"'

/**
 * Builds a placed route that shows the given collections.
 *
 * @param collections - The slugs of the collections its page shows.
 * @param label - The route's label, or none.
 * @returns The placed route.
 */
const buildPlacedRoute = (
  collections: string[],
  label?: string
): PlacedRoute => ({
  route: { slug: "content", collections, label },
  entries: collections.map((collection) => ({ collection })),
})

describe("validateRouteLabel", () => {
  it("accepts a route of one collection without a label", () => {
    expect(() =>
      validateRouteLabel(buildPlacedRoute(["recipe"]), WHERE)
    ).not.toThrow()
  })

  it("accepts a route of several collections with a label", () => {
    expect(() =>
      validateRouteLabel(buildPlacedRoute(["recipe", "link"], "Content"), WHERE)
    ).not.toThrow()
  })

  it("rejects a route of several collections without a label", () => {
    expect(() =>
      validateRouteLabel(buildPlacedRoute(["recipe", "link"]), WHERE)
    ).toThrow(`${WHERE} needs a "label", as it shows several collections`)
  })
})
