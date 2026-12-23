import { formatSuffixedPattern, formatSuffixedValue } from "../suffixed-value"

describe("formatSuffixedValue", () => {
  it("adds the suffix after a hyphen", () => {
    expect(formatSuffixedValue("soup", 2)).toBe("soup-2")
  })
})

describe("formatSuffixedPattern", () => {
  it("matches every suffixed form of the value", () => {
    expect(formatSuffixedPattern("soup")).toBe("soup-%")
  })
})
