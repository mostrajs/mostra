import { isRefusedByColumn } from "../is-refused-by-column"
import type { AnyField } from "../../../types/field"
import { FieldType } from "../../../../../config/admin-shared/constants/field-type"

/**
 * Builds a text field.
 *
 * @param nullable - Whether its column takes `null`.
 * @returns The field.
 */
const buildField = (nullable: boolean): AnyField => ({
  name: "title",
  label: "Title",
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable,
  multiline: false,
})

describe("isRefusedByColumn", () => {
  it.each([null, "", []])("refuses %j for a column without null", (value) => {
    expect(isRefusedByColumn(buildField(false), value)).toBe(true)
    expect(isRefusedByColumn(buildField(true), value)).toBe(false)
  })

  it("takes a filled value and a field that is left out", () => {
    expect(isRefusedByColumn(buildField(false), "Soup")).toBe(false)
    expect(isRefusedByColumn(buildField(false), undefined)).toBe(false)
  })
})
