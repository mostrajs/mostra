import { validateRouteList } from "../validate-route-list"

const WHERE = 'admin "routes"'

describe("validateRouteList", () => {
  it("accepts a list", () => {
    expect(() => validateRouteList([], WHERE)).not.toThrow()
  })

  it.each([[{}], ["recipes"], [undefined]])(
    "rejects %p, which is no list",
    (routes) => {
      expect(() => validateRouteList(routes, WHERE)).toThrow(
        `${WHERE} must be a list of routes`
      )
    }
  )
})
