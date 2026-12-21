import { validateRouteEntryKey } from "../validate-route-entry-key"

const WHERE = 'admin "routes" route "posts" collection "post"'

describe("validateRouteEntryKey", () => {
  it("accepts a key no other entry of the page has", () => {
    expect(() => validateRouteEntryKey("post", ["link"], WHERE)).not.toThrow()
  })

  it.each([["   "], [42]])("rejects the key %p, as it is no text", (key) => {
    expect(() => validateRouteEntryKey(key as string, [], WHERE)).toThrow(
      `${WHERE} needs a "key" of text`
    )
  })

  it("rejects a key another entry of the page has", () => {
    expect(() => validateRouteEntryKey("post", ["post"], WHERE)).toThrow(
      `${WHERE} takes the key "post", which another collection of the page has: give one a "key" of its own`
    )
  })
})
