import { addFieldDefaults } from "../add-field-defaults"
import type { AnyField } from "../../admin-shared/types/field"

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
  kind: "text",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

describe("addFieldDefaults", () => {
  it("adds the default of a field left out, false for a switch and null for any other", () => {
    expect(
      addFieldDefaults(
        [
          buildField("days", { kind: "number", defaultValue: 0 }),
          buildField("visible", { kind: "boolean", defaultValue: true }),
          buildField("vegan", { kind: "boolean" }),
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
      addFieldDefaults(
        [
          buildField("title", { defaultValue: "Soup" }),
          buildField("visible", { kind: "boolean", defaultValue: true }),
        ],
        values
      )
    ).toEqual(values)
  })
})
