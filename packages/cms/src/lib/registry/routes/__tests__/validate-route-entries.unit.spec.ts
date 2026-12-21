import type { Route } from "../../../config"
import { validateRouteEntries } from "../validate-route-entries"

const WHERE = 'admin "routes": route "content"'

/**
 * Builds a route with the given `collections`, as a JS config may give them.
 *
 * @param collections - The route's `collections`.
 * @returns The route.
 */
const buildRoute = (collections: unknown): Route =>
  ({ slug: "content", collections }) as Route

describe("validateRouteEntries", () => {
  it("returns each entry as an object, a slug as its collection", () => {
    expect(
      validateRouteEntries(
        buildRoute(["recipe", { collection: "link", key: "links" }]),
        WHERE
      )
    ).toEqual([{ collection: "recipe" }, { collection: "link", key: "links" }])
  })

  it.each([[[]], ["recipe"], [undefined]])(
    "rejects the collections %p, which are no list of one at least",
    (collections) => {
      expect(() =>
        validateRouteEntries(buildRoute(collections), WHERE)
      ).toThrow(
        `${WHERE} "collections" must be a list of one collection at least`
      )
    }
  )
})
