import { isRecord } from "../is-record"

describe("isRecord", () => {
  it("takes an object", () => {
    expect(isRecord({ key: "bold" })).toBe(true)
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
