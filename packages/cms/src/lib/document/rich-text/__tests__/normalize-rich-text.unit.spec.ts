import { buildRichText } from "../../../__tests__/utils/build-rich-text"
import { TEST_FORMAT } from "../../../__tests__/utils/build-test-editor"
import { FieldType } from "../../../config/admin-shared/constants/field-type"
import type { AnyField } from "../../../field"
import { normalizeRichText } from "../normalize-rich-text"

const field: AnyField = {
  name: "body",
  kind: FieldType.RICHTEXT,
  label: "Body",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  format: TEST_FORMAT,
}

describe("normalizeRichText", () => {
  it("keeps a document with text, and parses the column's JSON into one", () => {
    const document = buildRichText("Warm")

    expect(normalizeRichText(field, document)).toBe(document)
    expect(normalizeRichText(field, JSON.stringify(document))).toEqual(document)
  })

  it("turns plain text into what the field's editor reads it as", () => {
    expect(normalizeRichText(field, "Warm\nCold")).toEqual(
      buildRichText("Warm\nCold")
    )
  })

  it.each([
    ["nothing", undefined],
    ["null", null],
    ["an empty text", ""],
    ["a document without text", buildRichText("")],
    ["a document of another editor", { root: { type: "root", children: [] } }],
  ])("gives null for %s", (_name, value) => {
    expect(normalizeRichText(field, value)).toBeNull()
  })

  it("throws for a field without a format, as null would delete the content", () => {
    expect(() =>
      normalizeRichText({ ...field, format: undefined }, buildRichText("Warm"))
    ).toThrow('The richtext field "body" has no format')
  })
})
