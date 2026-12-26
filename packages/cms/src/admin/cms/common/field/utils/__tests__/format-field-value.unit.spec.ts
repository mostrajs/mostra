import {
  EMPTY_FIELD_VALUE,
  type FieldValueFormatters,
  formatFieldValue,
} from "../format-field-value"
import type { RichTextFormat } from "../../../../../../lib/config/admin-shared/types/rich-text-editor"
import type { Field } from "../../../../../../lib/field/admin-shared/types/field"
import { FieldType } from "../../../../../../lib/config/admin-shared/constants/field-type"

const formatters: FieldValueFormatters = {
  date: (value) => `date:${value}`,
  boolean: (value) => (value ? "Yes" : "No"),
}

/**
 * Builds a field of a kind.
 *
 * @param kind - The kind.
 * @param format - The format of a `richtext` field's editor.
 * @returns The field.
 */
const buildField = (kind: Field["kind"], format?: RichTextFormat): Field => ({
  name: "field",
  kind,
  label: "Field",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  format,
})

/** A format whose document is a list of lines, `{ lines: string[] }`. */
const linesFormat: RichTextFormat = {
  parse: (value) => value as object | null,
  isDocument: (value) => typeof value === "object" && value !== null,
  isEmpty: () => false,
  findError: () => undefined,
  formatPlainText: (document) =>
    (document as { lines: string[] }).lines.join("\n"),
}

describe("formatFieldValue", () => {
  it.each([null, undefined, "", []])("writes %p as a dash", (value) => {
    expect(
      formatFieldValue(value, buildField(FieldType.TEXT), formatters)
    ).toBe(EMPTY_FIELD_VALUE)
  })

  it("writes a date through its formatter", () => {
    expect(
      formatFieldValue("2026-11-19", buildField(FieldType.DATE), formatters)
    ).toBe("date:2026-11-19")
  })

  it("writes a boolean through its formatter, false included", () => {
    expect(
      formatFieldValue(true, buildField(FieldType.BOOLEAN), formatters)
    ).toBe("Yes")
    expect(
      formatFieldValue(false, buildField(FieldType.BOOLEAN), formatters)
    ).toBe("No")
  })

  it("joins a list with commas", () => {
    expect(
      formatFieldValue(
        ["vegan", "quick"],
        buildField(FieldType.TEXT_LIST),
        formatters
      )
    ).toBe("vegan, quick")
  })

  it("writes a number and a text as they are", () => {
    expect(formatFieldValue(4, buildField(FieldType.NUMBER), formatters)).toBe(
      "4"
    )
    expect(
      formatFieldValue("Soup", buildField(FieldType.TEXT), formatters)
    ).toBe("Soup")
  })

  it("writes rich text as its first line of text, and one without text as a dash", () => {
    const field = buildField(FieldType.RICHTEXT, linesFormat)

    expect(
      formatFieldValue(
        { lines: ["", "Free delivery", "Today"] },
        field,
        formatters
      )
    ).toBe("Free delivery")
    expect(formatFieldValue({ lines: [""] }, field, formatters)).toBe(
      EMPTY_FIELD_VALUE
    )
  })

  it("writes rich text as a dash when the Admin does not have its editor", () => {
    expect(
      formatFieldValue(
        { lines: ["Free delivery"] },
        buildField(FieldType.RICHTEXT),
        formatters
      )
    ).toBe(EMPTY_FIELD_VALUE)
  })
})
