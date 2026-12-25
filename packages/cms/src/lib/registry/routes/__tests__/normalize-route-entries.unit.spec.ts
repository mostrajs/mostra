import type { Route } from "../../../config"
import { normalizeRouteEntries } from "../normalize-route-entries"

const WHERE = 'admin "routes": route "content"'

/**
 * Builds a route with the given `collections`, as a JS config may give them.
 *
 * @param collections - The route's `collections`.
 * @returns The route.
 */
const buildRoute = (collections: unknown): Route =>
  ({ slug: "content", collections }) as Route

describe("normalizeRouteEntries", () => {
  it("returns each entry as an object, a slug as its collection", () => {
    expect(
      normalizeRouteEntries(
        buildRoute(["post", { collection: "link", key: "links" }]),
        WHERE
      )
    ).toEqual([{ collection: "post" }, { collection: "link", key: "links" }])
  })

  it.each([[[]], ["post"], [undefined]])(
    "rejects the collections %p, which are no list of one at least",
    (collections) => {
      expect(() =>
        normalizeRouteEntries(buildRoute(collections), WHERE)
      ).toThrow(
        `${WHERE} "collections" must be a list of one collection at least`
      )
    }
  )
})
