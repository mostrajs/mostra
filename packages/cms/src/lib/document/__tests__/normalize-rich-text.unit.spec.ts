import { normalizeRichText } from "../normalize-rich-text"

/** A rich text document of one paragraph holding the text. */
const buildDocument = (text: string) => ({
  root: {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", text }] }],
  },
})

describe("normalizeRichText", () => {
  it("keeps a document with text, and parses the column's JSON into one", () => {
    const document = buildDocument("Warm")

    expect(normalizeRichText(document)).toBe(document)
    expect(normalizeRichText(JSON.stringify(document))).toEqual(document)
  })

  it("turns plain text into one paragraph per line", () => {
    expect(
      normalizeRichText("Warm\nCold")?.root.children.map(
        (paragraph) => paragraph.children?.[0]?.text
      )
    ).toEqual(["Warm", "Cold"])
  })

  it.each([
    ["nothing", undefined],
    ["null", null],
    ["an empty text", ""],
    ["a document without text", buildDocument("")],
  ])("gives null for %s", (_name, value) => {
    expect(normalizeRichText(value)).toBeNull()
  })
})
