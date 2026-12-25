import { buildValuesWithDefaults } from "../build-values-with-defaults"
import type { AnyField } from "../../admin-shared/types/field"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Builds a field on a nullable column.
 *
 * @param name - The field's name.
 * @param overrides - What the test changes.
 * @returns The field.
 */
const buildField = (
  name: string,
  overrides: Partial<AnyField> = {}
): AnyField => ({
  name,
  label: name,
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

describe("buildValuesWithDefaults", () => {
  it("adds the default of a field left out, false for a switch and null for any other", () => {
    expect(
      buildValuesWithDefaults(
        [
          buildField("days", { kind: FieldType.NUMBER, defaultValue: 0 }),
          buildField("visible", {
            kind: FieldType.BOOLEAN,
            defaultValue: true,
          }),
          buildField("vegan", { kind: FieldType.BOOLEAN }),
          buildField("note"),
        ],
        { id: "tip_1" }
      )
    ).toEqual({
      id: "tip_1",
      days: 0,
      visible: true,
      vegan: false,
      note: null,
    })
  })

  it("keeps a value that is sent, null and false included", () => {
    const values = { title: null, visible: false }

    expect(
      buildValuesWithDefaults(
        [
          buildField("title", { defaultValue: "Soup" }),
          buildField("visible", {
            kind: FieldType.BOOLEAN,
            defaultValue: true,
          }),
        ],
        values
      )
    ).toEqual(values)
  })
})
