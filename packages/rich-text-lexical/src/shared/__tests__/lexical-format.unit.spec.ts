import { lexicalFormat } from "../lexical-format"
import type { RichTextDocument } from "../types/document"
import type { RichTextSettings } from "../types/settings"

const SETTINGS: RichTextSettings = { features: [] }

/** Values no document can be read from. */
const UNREADABLE_VALUES = [undefined, null, 1, true, [], {}, { root: null }]

/**
 * Parses a text as the document the tests read.
 *
 * @param text - The text.
 * @returns The document.
 */
const parseText = (text: string): object => {
  const document = lexicalFormat.parse(text)

  if (!document) {
    throw new Error("The text gave no document")
  }

  return document
}

describe("lexicalFormat", () => {
  it("reads a stored document back from its JSON", () => {
    const document = parseText("One\nTwo")

    expect(lexicalFormat.parse(JSON.stringify(document))).toEqual(document)
    expect(lexicalFormat.isDocument(document)).toBe(true)
  })

  it("writes a document's text, one line per block", () => {
    expect(lexicalFormat.formatPlainText(parseText("One\nTwo"))).toBe(
      "One\nTwo"
    )
  })

  it("tells a document without text from one with it", () => {
    expect(lexicalFormat.isEmpty(parseText("\n"))).toBe(true)
    expect(lexicalFormat.isEmpty(parseText("One"))).toBe(false)
  })

  it("finds no error in a document the field takes", () => {
    expect(lexicalFormat.findError(parseText("One"), SETTINGS)).toBeUndefined()
  })

  it("gives the message of the first error", () => {
    const document = { root: { type: "root", children: [{ type: "poll" }] } }

    expect(lexicalFormat.findError(document, SETTINGS)).toEqual(
      expect.stringContaining("poll")
    )
  })

  it.each(UNREADABLE_VALUES)("does not throw on %p", (value) => {
    expect(lexicalFormat.parse(value)).toBeNull()
    expect(lexicalFormat.isDocument(value)).toBe(false)
    expect(lexicalFormat.findError(value, SETTINGS)).toEqual(expect.any(String))

    const document = value as unknown as RichTextDocument

    expect(lexicalFormat.isEmpty(document)).toBe(true)
    expect(lexicalFormat.formatPlainText(document)).toBe("")
  })
})
