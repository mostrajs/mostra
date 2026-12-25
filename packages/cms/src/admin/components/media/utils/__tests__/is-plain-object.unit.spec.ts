import { isPlainObject } from "../is-plain-object"

describe("isPlainObject", () => {
  it("takes a block's values and an object with no prototype", () => {
    expect(isPlainObject({ title: "Soup" })).toBe(true)
    expect(isPlainObject(Object.create(null))).toBe(true)
  })

  it.each([
    ["null", null],
    ["a text", "Soup"],
    ["a list", []],
    ["a date", new Date()],
    ["a file", new File([], "soup.png")],
  ])("refuses %s", (_name, value) => {
    expect(isPlainObject(value)).toBe(false)
  })
})
