import { buildFieldFilter } from "../build-field-filter"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

describe("buildFieldFilter", () => {
  it("reads one value or a list as a list", () => {
    const filter = buildFieldFilter({ kind: FieldType.SELECT })

    expect(filter.parse("easy")).toEqual(["easy"])
    expect(filter.parse(["easy", "hard"])).toEqual(["easy", "hard"])
  })

  it("splits no value at a comma", () => {
    expect(
      buildFieldFilter({ kind: FieldType.TEXT_LIST }).parse("salt,pepper")
    ).toEqual(["salt,pepper"])
  })

  it.each<[string, unknown]>([
    ["an empty value", ""],
    ["an empty list", []],
    ["a list that holds an empty value", ["easy", ""]],
  ])("refuses %s", (_name, value) => {
    expect(
      buildFieldFilter({ kind: FieldType.RELATIONSHIP }).safeParse(value)
        .success
    ).toBe(false)
  })

  it("reads a boolean from its text", () => {
    const filter = buildFieldFilter({ kind: FieldType.BOOLEAN })

    expect(filter.parse("true")).toBe(true)
    expect(filter.safeParse("maybe").success).toBe(false)
  })

  it("reads a date as a value, a list or a comparison operator", () => {
    const filter = buildFieldFilter({ kind: FieldType.DATE })

    expect(filter.parse("2026-11-01")).toBe("2026-11-01")
    expect(filter.parse(["2026-11-01", "2026-11-02"])).toEqual([
      "2026-11-01",
      "2026-11-02",
    ])
    expect(
      filter.parse({ $gte: "2026-11-01T00:00:00Z", $lt: "2026-12-01" })
    ).toEqual({ $gte: "2026-11-01T00:00:00Z", $lt: "2026-12-01" })
  })

  it("refuses a date that is no ISO 8601 date", () => {
    const filter = buildFieldFilter({ kind: FieldType.DATE })

    expect(filter.safeParse("yesterday").success).toBe(false)
    expect(filter.safeParse({ $gte: "11/01/2026" }).success).toBe(false)
  })

  it.each(["$like", "$ilike", "$re", "$contains", "$foo"])(
    "refuses %s on a date, as a date column takes comparisons only",
    (operator) => {
      expect(
        buildFieldFilter({ kind: FieldType.DATE }).safeParse({
          [operator]: "2026-11-01",
        }).success
      ).toBe(false)
    }
  )
})
