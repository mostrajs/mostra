import { buildTakenValueCheck } from "../build-taken-value-check"

describe("buildTakenValueCheck", () => {
  it("answers a free value without a suggestion", () => {
    expect(buildTakenValueCheck({ slug: ["soup-2"] }, "slug", "soup")).toEqual({
      taken: false,
    })
  })

  it("suggests the first free suffixed form of a taken value", () => {
    expect(
      buildTakenValueCheck({ slug: ["soup", "soup-2"] }, "slug", "soup")
    ).toEqual({ taken: true, suggestion: "soup-3" })
  })

  it("answers a column with no taken values as free", () => {
    expect(buildTakenValueCheck({}, "slug", "soup")).toEqual({ taken: false })
  })
})
