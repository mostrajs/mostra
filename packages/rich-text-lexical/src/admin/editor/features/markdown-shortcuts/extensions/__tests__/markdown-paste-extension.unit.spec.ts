import { buildEditorFromExtensions } from "@lexical/extension"
import { ListExtension } from "@lexical/list"
import { HeadingNode, QuoteNode } from "@lexical/rich-text"
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isTextNode,
  configExtension,
  defineExtension,
  type LexicalEditor,
  PASTE_COMMAND,
} from "lexical"
import type { ResolvedRichTextFeature } from "../../../../../../shared/types/feature"
import { listFeatureMarkdownTransformers } from "../../../utils/list-feature-markdown-transformers"
import { MarkdownPasteExtension } from "../markdown-paste-extension"

/**
 * Builds an editor with the paste of the given features, holding one paragraph of text with the caret at
 * its end. It registers the heading and quote nodes without `RichTextExtension`, so no other paste
 * handler runs.
 *
 * @param features - The field's features.
 * @param text - The paragraph's text.
 * @returns The editor.
 */
const buildEditor = (
  features: ResolvedRichTextFeature[],
  text = ""
): LexicalEditor => {
  const editor = buildEditorFromExtensions(
    defineExtension({
      name: "test",
      nodes: [HeadingNode, QuoteNode],
      dependencies: [
        ListExtension,
        configExtension(MarkdownPasteExtension, {
          transformers: listFeatureMarkdownTransformers({ features }),
        }),
      ],
    })
  )

  editor.update(
    () => {
      const paragraph = $createParagraphNode()

      if (text) {
        paragraph.append($createTextNode(text))
      }
      $getRoot().clear().append(paragraph)
      paragraph.selectEnd()
    },
    { discrete: true }
  )

  return editor
}

/**
 * Pastes clipboard data into the editor, as a browser's paste event carries it.
 *
 * @param editor - The editor.
 * @param data - The clipboard's content by type.
 * @returns Whether a handler took the paste.
 */
const applyPaste = (editor: LexicalEditor, data: Record<string, string>) => {
  let handled = false

  editor.update(
    () => {
      const event = {
        clipboardData: { getData: (type: string) => data[type] ?? "" },
        preventDefault: jest.fn(),
      } as unknown as ClipboardEvent

      handled = editor.dispatchCommand(PASTE_COMMAND, event)
    },
    { discrete: true }
  )

  return handled
}

/**
 * Reads the root's blocks, a heading with its tag.
 *
 * @param editor - The editor.
 * @returns Each block's type, such as `heading:h2`.
 */
const readBlocks = (editor: LexicalEditor): string[] =>
  editor.getEditorState().read(() =>
    $getRoot()
      .getChildren()
      .map((block) =>
        block instanceof HeadingNode
          ? `heading:${block.getTag()}`
          : block.getType()
      )
  )

describe("MarkdownPasteExtension", () => {
  it("turns pasted Markdown into a heading and a list", () => {
    const editor = buildEditor([
      { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
      { key: "unorderedList", props: {} },
    ])

    expect(applyPaste(editor, { "text/plain": "## Title\n- one\n- two" })).toBe(
      true
    )
    expect(readBlocks(editor)).toEqual(
      expect.arrayContaining(["heading:h2", "list"])
    )
  })

  it("leaves a quote as text in a field without blockquote", () => {
    const editor = buildEditor([{ key: "bold", props: {} }])

    applyPaste(editor, { "text/plain": "> quote\nnext line" })

    expect(readBlocks(editor)).not.toContain("quote")
  })

  it("keeps the # of a heading level the field lacks", () => {
    const editor = buildEditor([
      { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
    ])

    applyPaste(editor, { "text/plain": "# Title\n## Subtitle" })

    expect(readBlocks(editor)).toEqual(["paragraph", "heading:h2"])
    expect(
      editor.read(() => $getRoot().getFirstChild()?.getTextContent())
    ).toBe("# Title")
  })

  it("keeps the marks of bold in a field with italic alone", () => {
    const editor = buildEditor([{ key: "italic", props: {} }])

    applyPaste(editor, { "text/plain": "**deal** and *offer*" })

    expect(
      editor.read(() =>
        $getRoot()
          .getAllTextNodes()
          .map((node) => [node.getTextContent(), node.hasFormat("italic")])
      )
    ).toEqual([
      ["**deal** and ", false],
      ["offer", true],
    ])
  })

  it("merges an inline paste into the paragraph, its text formatted", () => {
    const editor = buildEditor([{ key: "bold", props: {} }], "Hot ")

    applyPaste(editor, { "text/plain": "**deal**" })

    const paragraph = editor.getEditorState().read(() => {
      const block = $getRoot().getFirstChild()

      return $isElementNode(block)
        ? block.getChildren().map((child) => ({
            text: child.getTextContent(),
            bold: $isTextNode(child) && child.hasFormat("bold"),
          }))
        : []
    })

    expect(readBlocks(editor)).toEqual(["paragraph"])
    expect(paragraph).toEqual([
      { text: "Hot ", bold: false },
      { text: "deal", bold: true },
    ])
  })

  it("turns Markdown beside HTML, as a browser or an editor copies it", () => {
    const editor = buildEditor([
      { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
    ])

    expect(
      applyPaste(editor, {
        "text/plain": "## Siemka",
        "text/html": "<span>## Siemka</span>",
      })
    ).toBe(true)
    expect(readBlocks(editor)).toContain("heading:h2")
  })

  it("leaves to Lexical a page's HTML, a copy from Lexical, and one plain line", () => {
    const editor = buildEditor([
      { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
      { key: "italic", props: {} },
    ])

    expect(
      applyPaste(editor, {
        "text/plain": "First paragraph\nSecond paragraph",
        "text/html": "<p>First paragraph</p><p>Second paragraph</p>",
      })
    ).toBe(false)
    expect(
      applyPaste(editor, {
        "text/plain": "the user_id column",
        "text/html": "<p>the <b>user_id</b> column</p>",
      })
    ).toBe(false)
    expect(
      applyPaste(editor, {
        "text/plain": "## Title",
        "application/x-lexical-editor": "{}",
      })
    ).toBe(false)
    expect(applyPaste(editor, { "text/plain": "https://example.com" })).toBe(
      false
    )
  })
})
