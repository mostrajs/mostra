import type { AnyField } from "../../types/field"
import { isFilled } from "../is-filled"
import { FieldType } from "../../../../config/admin-shared/constants/field-type"
import { buildRichText } from "../../../../__tests__/utils/build-rich-text"
import { TEST_FORMAT } from "../../../../__tests__/utils/build-test-editor"

const text: AnyField = {
  name: "note",
  label: "Note",
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
}
const richText: AnyField = {
  name: "body",
  label: "Body",
  kind: FieldType.RICHTEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  format: TEST_FORMAT,
}

describe("isFilled", () => {
  it.each([undefined, null, "", []])("takes %p as empty", (value) => {
    expect(isFilled(text, value)).toBe(false)
  })

  it.each(["Simmer", 0, false, ["spicy"]])("takes %p as filled", (value) => {
    expect(isFilled(text, value)).toBe(true)
  })

  it("takes a rich text without text as empty", () => {
    expect(isFilled(richText, buildRichText(""))).toBe(false)
    expect(isFilled(richText, buildRichText("Simmer"))).toBe(true)
  })

  it.each([
    ["a document without text", buildRichText(""), true],
    ["null", null, false],
    ["an empty text", "", false],
    ["an empty list", [], false],
  ])(
    "takes %s by its value alone when the Admin does not have the field's editor",
    (_name, value, filled) => {
      expect(isFilled({ ...richText, format: undefined }, value)).toBe(filled)
    }
  )
})
