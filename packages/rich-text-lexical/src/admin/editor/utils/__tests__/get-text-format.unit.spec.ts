import { getTextFormat } from "../get-text-format"
import type { TextFormatKey } from "../../types/text-format"

describe("getTextFormat", () => {
  it("gives every format feature Lexical's name of its format", () => {
    const keys: TextFormatKey[] = [
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "inlineCode",
      "subscript",
      "superscript",
    ]

    expect(keys.map((key) => getTextFormat(key))).toEqual([
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "code",
      "subscript",
      "superscript",
    ])
  })

  it("throws for a feature whose definition names no text format", () => {
    expect(() => getTextFormat("heading" as TextFormatKey)).toThrow(
      'The rich text feature "heading" names no text format'
    )
  })
})
