import { isDefaultValue } from "../is-default-value"
import type { AnyField } from "../../../types/field"
import { FieldType } from "../../../../../config/admin-shared/constants/field-type"

/**
 * Builds a field with a default.
 *
 * @param overrides - What differs from a text without a default.
 * @returns The field.
 */
const buildField = (overrides: Partial<AnyField>): AnyField => ({
  name: "field",
  label: "Field",
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

describe("isDefaultValue", () => {
  it("compares a value with the default by content", () => {
    const level = buildField({ kind: FieldType.SELECT, defaultValue: "easy" })
    const tags = buildField({
      kind: FieldType.TEXT_LIST,
      defaultValue: ["a", "b"],
    })

    expect(isDefaultValue(level, "easy")).toBe(true)
    expect(isDefaultValue(level, "hard")).toBe(false)
    expect(isDefaultValue(tags, ["a", "b"])).toBe(true)
    expect(isDefaultValue(tags, ["a"])).toBe(false)
  })

  it("compares a date by its time, whether it is a text or a date", () => {
    const opened = buildField({
      kind: FieldType.DATE,
      defaultValue: "2026-01-31T10:00:00+01:00",
    })

    expect(isDefaultValue(opened, "2026-01-31T09:00:00.000Z")).toBe(true)
    expect(isDefaultValue(opened, new Date("2026-01-31T09:00:00Z"))).toBe(true)
    expect(isDefaultValue(opened, "2026-01-31T10:00:00.000Z")).toBe(false)
    expect(isDefaultValue(opened, "not a date")).toBe(false)
  })

  it("finds no default in a field without one, an empty value included", () => {
    expect(isDefaultValue(buildField({}), undefined)).toBe(false)
    expect(isDefaultValue(buildField({}), "easy")).toBe(false)
  })
})
