import { buildCacheOptions } from "../build-cache-options"

describe("buildCacheOptions", () => {
  it("tags a cached read with the collection's list tag", () => {
    expect(buildCacheOptions({ key: "TestPost" }, true)).toEqual({
      cache: {
        enable: true,
        tags: ["TestPost:list:*"],
        computeAutomaticTags: true,
      },
    })
  })

  it.each([false, undefined])("gives no option when cached is %s", (cached) => {
    expect(buildCacheOptions({ key: "TestPost" }, cached)).toEqual({})
  })
})
