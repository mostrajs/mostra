import { isPlainObject } from "../is-plain-object"

describe("isPlainObject", () => {
  it("takes an object made by a literal and one with no prototype", () => {
    expect(isPlainObject({ key: "bold" })).toBe(true)
    expect(isPlainObject(Object.create(null))).toBe(true)
  })

  it.each([
    ["null", null],
    ["nothing", undefined],
    ["a text", "bold"],
    ["a list", []],
    ["a date", new Date()],
    ["an object of a class", new (class Feature {})()],
  ])("refuses %s", (_name, value) => {
    expect(isPlainObject(value)).toBe(false)
  })
})
