import type { AnyField, FieldKind } from "../../admin-shared/types/field"
import { isArrayColumnField } from "../is-array-column-field"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Builds a field of a kind.
 *
 * @param kind - The kind.
 * @param multiple - Whether it holds several values.
 * @returns The field.
 */
const buildField = (kind: FieldKind, multiple?: true): AnyField => ({
  name: "field",
  kind,
  label: "Field",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  multiple,
})

describe("isArrayColumnField", () => {
  it.each<[string, AnyField]>([
    ["a text_list", buildField(FieldType.TEXT_LIST)],
    ["a multiple combobox", buildField(FieldType.COMBOBOX, true)],
    ["a multiple media field", buildField(FieldType.MEDIA, true)],
  ])("tells %s holds a list", (_label, field) => {
    expect(isArrayColumnField(field)).toBe(true)
  })

  it.each<[string, AnyField]>([
    ["a combobox of one value", buildField(FieldType.COMBOBOX)],
    ["a select", buildField(FieldType.SELECT)],
    ["a manyToMany relationship", buildField(FieldType.RELATIONSHIP, true)],
  ])("tells %s holds no list", (_label, field) => {
    expect(isArrayColumnField(field)).toBe(false)
  })
})
