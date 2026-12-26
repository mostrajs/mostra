import { buildRichText } from "../../../__tests__/utils/build-rich-text"
import type { AnyField, FieldKind } from "../../../field"
import { normalizeFieldValue } from "../normalize-field-value"
import { FieldType } from "../../../config/admin-shared/constants/field-type"
import { TEST_FORMAT } from "../../../__tests__/utils/build-test-editor"

/**
 * Builds a field of a kind.
 *
 * @param kind - The kind.
 * @returns The field.
 */
const buildField = (kind: FieldKind): AnyField => ({
  name: "body",
  kind,
  label: "Body",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  format: kind === FieldType.RICHTEXT ? TEST_FORMAT : undefined,
})

describe("normalizeFieldValue", () => {
  it("parses a richtext value stored as its JSON into its document", () => {
    const document = buildRichText("Warm")

    expect(
      normalizeFieldValue(
        buildField(FieldType.RICHTEXT),
        JSON.stringify(document)
      )
    ).toEqual(document)
  })

  it("gives null for a richtext document without text", () => {
    expect(
      normalizeFieldValue(buildField(FieldType.RICHTEXT), buildRichText(""))
    ).toBeNull()
  })

  it("keeps the value of any other field as it was", () => {
    expect(normalizeFieldValue(buildField(FieldType.TEXT), "")).toBe("")
  })
})
