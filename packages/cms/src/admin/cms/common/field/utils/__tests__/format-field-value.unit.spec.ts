import {
  EMPTY_FIELD_VALUE,
  type FieldValueFormatters,
  formatFieldValue,
} from "../format-field-value"
import { FieldType } from "../../../../../../lib/config/admin-shared/constants/field-type"

const formatters: FieldValueFormatters = {
  date: (value) => `date:${value}`,
  boolean: (value) => (value ? "Yes" : "No"),
}

describe("formatFieldValue", () => {
  it.each([null, undefined, "", []])("writes %p as a dash", (value) => {
    expect(formatFieldValue(value, FieldType.TEXT, formatters)).toBe(
      EMPTY_FIELD_VALUE
    )
  })

  it("writes a date through its formatter", () => {
    expect(formatFieldValue("2026-11-19", FieldType.DATE, formatters)).toBe(
      "date:2026-11-19"
    )
  })

  it("writes a boolean through its formatter, false included", () => {
    expect(formatFieldValue(true, FieldType.BOOLEAN, formatters)).toBe("Yes")
    expect(formatFieldValue(false, FieldType.BOOLEAN, formatters)).toBe("No")
  })

  it("joins a list with commas", () => {
    expect(
      formatFieldValue(["vegan", "quick"], FieldType.TEXT_LIST, formatters)
    ).toBe("vegan, quick")
  })

  it("writes a number and a text as they are", () => {
    expect(formatFieldValue(4, FieldType.NUMBER, formatters)).toBe("4")
    expect(formatFieldValue("Soup", FieldType.TEXT, formatters)).toBe("Soup")
  })

  it("writes rich text as its first line of text, and one without text as a dash", () => {
    const buildParagraph = (text: string) => ({
      type: "paragraph",
      children: text ? [{ type: "text", text }] : [],
    })
    const buildDocument = (...texts: string[]) => ({
      root: { type: "root", children: texts.map(buildParagraph) },
    })

    expect(
      formatFieldValue(
        buildDocument("", "Free delivery", "Today"),
        FieldType.RICHTEXT,
        formatters
      )
    ).toBe("Free delivery")
    expect(
      formatFieldValue(buildDocument(""), FieldType.RICHTEXT, formatters)
    ).toBe(EMPTY_FIELD_VALUE)
  })
})
