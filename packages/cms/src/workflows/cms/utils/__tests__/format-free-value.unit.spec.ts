import { formatFreeValue } from "../format-free-value"

describe("formatFreeValue", () => {
  it("keeps a base no document holds", () => {
    expect(formatFreeValue("soup", ["soup-2"])).toBe("soup")
  })

  it("adds the first free suffix to a taken base", () => {
    expect(formatFreeValue("soup", ["soup", "soup-2", "soup-4"])).toBe("soup-3")
  })

  it("ignores values that only start like the base", () => {
    expect(formatFreeValue("soup", ["soup", "soup-pie"])).toBe("soup-2")
  })
})
