import type { AnyField, FieldKind } from "../../types/field"
import { isMediaField } from "../is-media-field"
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

describe("isMediaField", () => {
  it("tells a media field from a text field", () => {
    expect(isMediaField(buildField(FieldType.MEDIA))).toBe(true)
    expect(isMediaField(buildField(FieldType.TEXT))).toBe(false)
  })
})
