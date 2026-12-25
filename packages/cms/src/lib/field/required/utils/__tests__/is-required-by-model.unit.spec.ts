import type { ModelColumn } from "../../../../model/admin-shared/types/model-description"
import { isRequiredByModel } from "../is-required-by-model"
import { FieldType } from "../../../../config/admin-shared/constants/field-type"

/**
 * Builds a column that is not nullable and has no default.
 *
 * @param overrides - What the test changes.
 * @returns The column.
 */
const buildColumn = (overrides: Partial<ModelColumn> = {}): ModelColumn => ({
  name: "days",
  dataType: "number",
  nullable: false,
  hasDefault: false,
  searchable: false,
  translatable: false,
  unique: false,
  ...overrides,
})

describe("isRequiredByModel", () => {
  it("takes the model's default of a column the config does not list", () => {
    expect(isRequiredByModel(buildColumn())).toBe(true)
    expect(isRequiredByModel(buildColumn({ hasDefault: true }))).toBe(false)
  })

  it("takes the config's default alone of a listed column", () => {
    const column = buildColumn({ hasDefault: true })

    expect(
      isRequiredByModel(column, { type: FieldType.NUMBER, label: "Days" })
    ).toBe(true)
    expect(
      isRequiredByModel(column, {
        type: FieldType.NUMBER,
        label: "Days",
        defaultValue: 0,
      })
    ).toBe(false)
  })

  it("needs nothing for a switch, whose empty value is false, and for a nullable column", () => {
    expect(
      isRequiredByModel(buildColumn(), {
        type: FieldType.BOOLEAN,
        label: "Visible",
      })
    ).toBe(false)
    expect(
      isRequiredByModel(buildColumn({ nullable: true }), {
        type: FieldType.NUMBER,
        label: "Days",
      })
    ).toBe(false)
  })
})
