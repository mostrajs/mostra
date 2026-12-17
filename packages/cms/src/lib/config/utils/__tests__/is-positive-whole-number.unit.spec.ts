import { isPositiveWholeNumber } from "../is-positive-whole-number"

describe("isPositiveWholeNumber", () => {
  it.each([1, 100, 5000])("takes %p", (value) => {
    expect(isPositiveWholeNumber(value)).toBe(true)
  })

  it.each([0, -1, 1.5, Infinity, NaN, "1", null, undefined])(
    "refuses %p",
    (value) => {
      expect(isPositiveWholeNumber(value)).toBe(false)
    }
  )

  it("takes the largest number and refuses the next one", () => {
    expect(isPositiveWholeNumber(100, 100)).toBe(true)
    expect(isPositiveWholeNumber(101, 100)).toBe(false)
  })
})
