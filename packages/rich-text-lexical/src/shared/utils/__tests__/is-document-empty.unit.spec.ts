import { isDocumentEmpty } from "../is-document-empty"
import type { RichTextDocument, RichTextNode } from "../../types/document"

/**
 * Builds a document of blocks.
 *
 * @param blocks - The root's children.
 * @returns The document.
 */
const buildDocument = (...blocks: RichTextNode[]): RichTextDocument => ({
  root: { type: "root", children: blocks },
})

describe("isDocumentEmpty", () => {
  it.each([
    ["nothing", null],
    ["a root without blocks", buildDocument()],
    ["an empty paragraph", buildDocument({ type: "paragraph", children: [] })],
    [
      "line breaks and empty texts",
      buildDocument({
        type: "paragraph",
        children: [{ type: "linebreak" }, { type: "text", text: "" }],
      }),
    ],
  ])("is true for %s", (_name, document) => {
    expect(isDocumentEmpty(document)).toBe(true)
  })

  it("is false for a text deep in a list's link", () => {
    const document = buildDocument({
      type: "list",
      children: [
        {
          type: "listitem",
          children: [{ type: "link", children: [{ type: "text", text: "a" }] }],
        },
      ],
    })

    expect(isDocumentEmpty(document)).toBe(false)
  })

  it("is false for a single space, which an editor typed", () => {
    const document = buildDocument({
      type: "paragraph",
      children: [{ type: "text", text: " " }],
    })

    expect(isDocumentEmpty(document)).toBe(false)
  })

  it("walks a document nested thousands of levels deep without overflowing the stack", () => {
    let node: RichTextNode = { type: "text", text: "deep" }

    for (let index = 0; index < 20000; index++) {
      node = { type: "listitem", children: [node] }
    }

    expect(isDocumentEmpty(buildDocument(node))).toBe(false)
  })
})
