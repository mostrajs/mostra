import { isPlainObject } from "../is-plain-object"

describe("isPlainObject", () => {
  it("takes an object", () => {
    expect(isPlainObject({ key: "bold" })).toBe(true)
  })

  it.each([
    ["null", null],
    ["a list", []],
    ["a text", "bold"],
    ["nothing", undefined],
  ])("refuses %s", (_name, value) => {
    expect(isPlainObject(value)).toBe(false)
  })
})
