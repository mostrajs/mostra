import { hasLiveTranslation } from "../has-live-translation"

describe("hasLiveTranslation", () => {
  it("is true when one row has a filled field", () => {
    expect(
      hasLiveTranslation({
        tpost_1: { id: "trans_1", translations: { title: "" } },
        tcard_1: { id: "trans_2", translations: { title: "Karte" } },
      })
    ).toBe(true)
  })

  it.each([
    ["no translation", {}],
    [
      "only empty fields",
      {
        tpost_1: { id: "trans_1", translations: { title: "", excerpt: null } },
      },
    ],
  ])("is false with %s", (_case, live) => {
    expect(hasLiveTranslation(live)).toBe(false)
  })
})
