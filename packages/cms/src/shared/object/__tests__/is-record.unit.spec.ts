import { isRecord } from "../is-record"

describe("isRecord", () => {
  it("takes an object, a date included", () => {
    expect(isRecord({ key: "bold" })).toBe(true)
    expect(isRecord(new Date())).toBe(true)
  })

  it.each([
    ["null", null],
    ["a list", []],
    ["a text", "bold"],
    ["nothing", undefined],
  ])("refuses %s", (_name, value) => {
    expect(isRecord(value)).toBe(false)
  })
})
