import { formatPlainText } from "../format-plain-text"
import type { RichTextNode } from "../../types/document"

/**
 * Builds a text node.
 *
 * @param text - Its text.
 * @returns The node.
 */
const buildText = (text: string): RichTextNode => ({ type: "text", text })

/**
 * Builds a list item.
 *
 * @param children - The nodes it holds.
 * @returns The item.
 */
const buildItem = (...children: RichTextNode[]): RichTextNode => ({
  type: "listitem",
  children,
})

/**
 * Builds a document of root nodes, or of values in their place.
 *
 * @param blocks - The root's children.
 * @returns The document.
 */
const buildDocument = (...blocks: unknown[]) => ({
  root: { type: "root", children: blocks },
})

/**
 * Builds a text in quotes, each in the one before.
 *
 * @param quotes - How many quotes hold the text.
 * @returns The outermost quote.
 */
const buildNestedText = (quotes: number): RichTextNode =>
  Array.from({ length: quotes }).reduce<RichTextNode>(
    (inner) => ({ type: "quote", children: [inner] }),
    buildText("deep")
  )

describe("formatPlainText", () => {
  it("is empty for nothing", () => {
    expect(formatPlainText(null)).toBe("")
  })

  it("skips a child that is no node, and children that are no list", () => {
    const document = buildDocument(
      null,
      { type: "paragraph", children: [null, buildText("One"), 5, {}] },
      { type: "paragraph", children: "text" },
      { type: "list", children: [null, buildItem(buildText("Two"))] }
    )

    expect(formatPlainText(document)).toBe("One\n\nTwo")
  })

  it("writes a text 64 levels deep, and stops there", () => {
    expect(formatPlainText(buildDocument(buildNestedText(63)))).toBe("deep")
    expect(formatPlainText(buildDocument(buildNestedText(64)))).toBe("")
    expect(formatPlainText(buildDocument(buildNestedText(20000)))).toBe("")
  })

  it("writes a tab, in a link too", () => {
    const tab = { type: "tab", text: "\t" }
    const link = { type: "link", url: "/", children: [tab, buildText("b")] }

    expect(
      formatPlainText(
        buildDocument({
          type: "paragraph",
          children: [buildText("a"), tab, link],
        })
      )
    ).toBe("a\t\tb")
  })

  it("writes one line per block and per list item, nested ones included, without formatting", () => {
    const document = {
      root: {
        type: "root" as const,
        children: [
          { type: "heading", tag: "h2", children: [buildText("Title")] },
          {
            type: "paragraph",
            children: [
              { ...buildText("Bold"), format: 1 },
              buildText(" and "),
              { type: "link", url: "/", children: [buildText("a link")] },
              { type: "linebreak" },
              buildText("next line"),
            ],
          },
          { type: "paragraph", children: [] },
          { type: "quote", children: [buildText("Quoted")] },
          {
            type: "list",
            children: [
              buildItem(buildText("One")),
              buildItem({
                type: "list",
                children: [buildItem(buildText("Nested"))],
              }),
              buildItem(buildText("Two")),
            ],
          },
        ],
      },
    }

    expect(formatPlainText(document)).toBe(
      [
        "Title",
        "Bold and a link",
        "next line",
        "",
        "Quoted",
        "One",
        "Nested",
        "Two",
      ].join("\n")
    )
  })
})
