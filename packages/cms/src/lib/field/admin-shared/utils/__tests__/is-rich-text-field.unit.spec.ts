import type { AnyField, FieldKind } from "../../types/field"
import { isRichTextField } from "../is-rich-text-field"
import { FieldType } from "../../../../config/admin-shared/constants/field-type"

/**
 * Builds a field of a kind.
 *
 * @param kind - The kind.
 * @returns The field.
 */
const buildField = (kind: FieldKind): AnyField => ({
  name: "field",
  kind,
  label: "Field",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
})

describe("isRichTextField", () => {
  it("tells a richtext field from a text field", () => {
    expect(isRichTextField(buildField(FieldType.RICHTEXT))).toBe(true)
    expect(isRichTextField(buildField(FieldType.TEXT))).toBe(false)
  })
})
