import type { AnyField } from "../../types/field"
import { isFilled } from "../is-filled"
import { FieldType } from "../../../../config/admin-shared/constants/field-type"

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
}

/**
 * Builds a rich text document of one paragraph.
 *
 * @param content - The paragraph's text. Without it, the paragraph is empty.
 * @returns The document.
 */
const buildRichText = (content?: string) => ({
  root: {
    type: "root",
    children: [
      {
        type: "paragraph",
        children: content ? [{ type: "text", text: content }] : [],
      },
    ],
  },
})

describe("isFilled", () => {
  it.each([undefined, null, "", []])("takes %p as empty", (value) => {
    expect(isFilled(text, value)).toBe(false)
  })

  it.each(["Simmer", 0, false, ["spicy"]])("takes %p as filled", (value) => {
    expect(isFilled(text, value)).toBe(true)
  })

  it("takes a rich text without text as empty", () => {
    expect(isFilled(richText, buildRichText())).toBe(false)
    expect(isFilled(richText, buildRichText("Simmer"))).toBe(true)
  })
})
