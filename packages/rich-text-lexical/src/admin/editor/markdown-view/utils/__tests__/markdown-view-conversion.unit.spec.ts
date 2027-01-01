import {
  buildEditorFromExtensions,
  HorizontalRuleExtension,
} from "@lexical/extension"
import { HistoryExtension } from "@lexical/history"
import { $createLinkNode, $isLinkNode, LinkExtension } from "@lexical/link"
import { ListExtension } from "@lexical/list"
import { $convertFromMarkdownString } from "@lexical/markdown"
import { RichTextExtension } from "@lexical/rich-text"
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isTextNode,
  configExtension,
  defineExtension,
  type LexicalEditor,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  UNDO_COMMAND,
} from "lexical"
import { DEFAULT_FEATURES } from "../../../../../shared/features/constants/default-features"
import { isDocumentEmpty } from "../../../../../shared/utils/is-document-empty"
import { formatPlainText } from "../../../../../shared/utils/format-plain-text"
import { validateDocument } from "../../../../../shared/validate/validate-document"
import type { RichTextDocument } from "../../../../../shared/types/document"
import type { ResolvedRichTextFeature } from "../../../../../shared/types/feature"
import { listAllFeatureMarkdownTransformers } from "../../../features/utils/list-all-feature-markdown-transformers"
import { listFeatureMarkdownTransformers } from "../../../features/utils/list-feature-markdown-transformers"
import { applyMarkdown } from "../apply-markdown"
import { formatMarkdown } from "../format-markdown"

/** A document of every default feature Markdown writes, as Markdown. */
const DEFAULT_DOCUMENT_MARKDOWN = [
  "## Title",
  "### Subtitle",
  "- one\n    - nested\n- two",
  "1. first\n2. second",
  "> quote",
  "**bold** *italic* ~~struck~~ `code` [a link](https://example.com)",
  "line one\nline two",
].join("\n\n")

/**
 * Builds an editor with the nodes and the history the field's editor has, holding the document the
 * Markdown makes, with the caret at its end.
 *
 * @param markdown - The document, as Markdown.
 * @returns The editor.
 */
const buildEditor = (markdown: string): LexicalEditor => {
  const editor = buildEditorFromExtensions(
    defineExtension({
      name: "test",
      dependencies: [
        RichTextExtension,
        // Off by default where there is no `window`, as under Jest's node environment.
        configExtension(HistoryExtension, { disabled: false }),
        ListExtension,
        LinkExtension,
        HorizontalRuleExtension,
      ],
    })
  )

  editor.update(
    () => {
      $convertFromMarkdownString(markdown, listAllFeatureMarkdownTransformers())
      $getRoot().selectEnd()
    },
    { discrete: true }
  )

  return editor
}

/**
 * Reads the editor's document as it is saved, once the pending updates are committed, as an undo's
 * is not until the next read.
 *
 * @param editor - The editor.
 * @returns The document.
 */
const getEditorDocument = (editor: LexicalEditor) =>
  editor.read(
    () => editor.getEditorState().toJSON() as unknown as RichTextDocument
  )

/**
 * Reads the text of each top-level block.
 *
 * @param editor - The editor.
 * @returns The texts, in order.
 */
const listBlockTexts = (editor: LexicalEditor) =>
  editor.read(() =>
    $getRoot()
      .getChildren()
      .map((block) => block.getTextContent())
  )

/**
 * Opens the Markdown view as its menu item does: it writes the document as Markdown.
 *
 * @param editor - The editor.
 * @returns The Markdown the text area starts with.
 */
const openView = (editor: LexicalEditor): string =>
  formatMarkdown(editor, listAllFeatureMarkdownTransformers())

/**
 * Reads a text back as the view's first edit does, in a history entry of its own.
 *
 * @param editor - The editor.
 * @param features - The field's features.
 * @param markdown - The text after the edit.
 */
const applyFirstEdit = (
  editor: LexicalEditor,
  features: readonly ResolvedRichTextFeature[],
  markdown: string
) =>
  applyMarkdown(
    editor,
    markdown,
    listFeatureMarkdownTransformers({ features }),
    HISTORY_PUSH_TAG
  )

/**
 * Opens the view and reads its text back as it is, as an edit does that changes nothing.
 *
 * @param editor - The editor.
 * @param features - The field's features.
 * @returns The Markdown the text area starts with.
 */
const openAndReadBack = (
  editor: LexicalEditor,
  features: readonly ResolvedRichTextFeature[]
): string => {
  const markdown = openView(editor)

  applyFirstEdit(editor, features, markdown)

  return markdown
}

/**
 * Reads each text with its format bits.
 *
 * @param editor - The editor.
 * @returns The texts, in order.
 */
const listFormattedTexts = (editor: LexicalEditor): [string, number][] =>
  editor.read(() =>
    $getRoot()
      .getAllTextNodes()
      .map((node) => [node.getTextContent(), node.getFormat()])
  )

describe("formatMarkdown and applyMarkdown", () => {
  it("bring a document of the default features back unchanged, a line break included", () => {
    const editor = buildEditor(DEFAULT_DOCUMENT_MARKDOWN)
    const before = getEditorDocument(editor)

    const markdown = openAndReadBack(editor, DEFAULT_FEATURES)

    expect(markdown).toBe(DEFAULT_DOCUMENT_MARKDOWN)
    expect(getEditorDocument(editor)).toEqual(before)
    expect(
      editor.read(() =>
        $getRoot()
          .getChildren()
          .map((block) => block.getType())
      )
    ).toEqual([
      "heading",
      "heading",
      "list",
      "list",
      "quote",
      "paragraph",
      "paragraph",
    ])
    expect(
      editor.read(() => {
        const last = $getRoot().getLastChild()

        return $isElementNode(last)
          ? last.getChildren().map((child) => child.getType())
          : []
      })
    ).toEqual(["text", "linebreak", "text"])
  })

  it("change nothing in the document when the view opens, what Markdown cannot write included", () => {
    const editor = buildEditor("")
    editor.update(
      () => {
        const link = $createLinkNode("/about", { target: "_blank" })
        const paragraph = $createParagraphNode()
        paragraph.append(
          $createTextNode("2025. A year"),
          link.append($createTextNode("under").toggleFormat("underline"))
        )
        $getRoot().clear().append(paragraph, $createParagraphNode())
      },
      { discrete: true }
    )
    const before = getEditorDocument(editor)

    expect(openView(editor)).toContain("2025. A year")
    expect(getEditorDocument(editor)).toEqual(before)
  })

  it("keep the # of a heading level the field lacks, and read those it has", () => {
    const editor = buildEditor("")
    const features: ResolvedRichTextFeature[] = [
      { key: "heading", props: { enabledHeadingSizes: ["h2", "h4"] } },
    ]

    applyFirstEdit(editor, features, "# One\n## Two\n### Three\n#### Four")

    expect(listBlockTexts(editor)).toEqual([
      "# One",
      "Two",
      "### Three",
      "Four",
    ])
  })

  it("keep every line as it is in a field whose heading feature has no level", () => {
    const editor = buildEditor("")
    const features: ResolvedRichTextFeature[] = [
      { key: "heading", props: { enabledHeadingSizes: [] } },
    ]

    applyFirstEdit(editor, features, "# One\n\n indented")

    expect(listBlockTexts(editor)).toEqual(["# One", " indented"])
  })

  it("keep a tab as a node the field takes", () => {
    const editor = buildEditor("")

    applyFirstEdit(editor, DEFAULT_FEATURES, "a\tb")

    expect(
      validateDocument(getEditorDocument(editor), {
        features: DEFAULT_FEATURES,
      })
    ).toEqual([])
    expect(formatPlainText(getEditorDocument(editor))).toBe("a\tb")
  })

  it("keep the bold marks in a field with italic and no bold", () => {
    const editor = buildEditor("**bold** *italic* ***both***")

    openAndReadBack(editor, [{ key: "italic", props: {} }])

    expect(listFormattedTexts(editor)).toEqual([
      ["**bold** ", 0],
      ["italic", 2],
      [" **", 0],
      ["both", 2],
      ["**", 0],
    ])
  })

  it("leave underline and superscript text unformatted once the text is read back", () => {
    const editor = buildEditor("")
    editor.update(
      () => {
        const paragraph = $createParagraphNode()
        paragraph.append(
          $createTextNode("under").toggleFormat("underline"),
          $createTextNode(" x"),
          $createTextNode("2").toggleFormat("superscript")
        )
        $getRoot().clear().append(paragraph)
      },
      { discrete: true }
    )

    expect(openAndReadBack(editor, DEFAULT_FEATURES)).toBe("under x2")
    expect(
      editor.read(() =>
        $getRoot()
          .getAllTextNodes()
          .map((node) => node.getFormat())
      )
    ).toEqual([0])
    expect(listBlockTexts(editor)).toEqual(["under x2"])
  })

  it("keeps what the field lacks as its Markdown in a paragraph", () => {
    const editor = buildEditor("## Title\n\n**bold**")
    const features: ResolvedRichTextFeature[] = []

    openAndReadBack(editor, features)

    expect(
      editor.read(() =>
        $getRoot()
          .getChildren()
          .map((block) => block.getType())
      )
    ).toEqual(["paragraph", "paragraph"])
    expect(listBlockTexts(editor)).toEqual(["## Title", "**bold**"])
  })

  it("writes a horizontal rule as --- and reads it back only in a field with the feature", () => {
    const withRule = buildEditor("Before\n\n---\n\nAfter")
    const withoutRule = buildEditor("Before\n\n---\n\nAfter")

    expect(
      openAndReadBack(withRule, [{ key: "horizontalRule", props: {} }])
    ).toBe("Before\n\n---\n\nAfter")
    openAndReadBack(withoutRule, [])

    expect(
      withRule.read(() =>
        $getRoot()
          .getChildren()
          .map((block) => block.getType())
      )
    ).toEqual(["paragraph", "horizontalrule", "paragraph"])
    expect(listBlockTexts(withoutRule)).toEqual(["Before", "---", "After"])
  })

  it("makes a link only in a field with links", () => {
    const withLink = buildEditor("")
    const withoutLink = buildEditor("")
    const features = DEFAULT_FEATURES.filter(({ key }) => key !== "link")

    applyMarkdown(
      withLink,
      "[a](https://example.com)",
      listFeatureMarkdownTransformers({ features: DEFAULT_FEATURES }),
      HISTORY_MERGE_TAG
    )
    applyMarkdown(
      withoutLink,
      "[a](https://example.com)",
      listFeatureMarkdownTransformers({ features }),
      HISTORY_MERGE_TAG
    )

    expect(
      withLink.read(() =>
        $getRoot()
          .getAllTextNodes()
          .map((node) => {
            const parent = node.getParent()

            return $isLinkNode(parent) ? parent.getURL() : null
          })
      )
    ).toEqual(["https://example.com"])
    expect(listBlockTexts(withoutLink)).toEqual(["[a](https://example.com)"])
  })

  it("makes an empty document of an empty text", () => {
    const editor = buildEditor("Some text")

    applyMarkdown(
      editor,
      "",
      listFeatureMarkdownTransformers({ features: DEFAULT_FEATURES }),
      HISTORY_MERGE_TAG
    )

    expect(isDocumentEmpty(getEditorDocument(editor))).toBe(true)
  })

  it("leave no selection, and undo in one step to the document before the view", () => {
    const editor = buildEditor("Before *the view*")
    const before = getEditorDocument(editor)

    openView(editor)
    applyFirstEdit(editor, DEFAULT_FEATURES, "Before")
    applyMarkdown(
      editor,
      "Before the edit",
      listFeatureMarkdownTransformers({ features: DEFAULT_FEATURES }),
      HISTORY_MERGE_TAG
    )

    expect(editor.read(() => $getSelection())).toBeNull()
    expect(listBlockTexts(editor)).toEqual(["Before the edit"])

    editor.dispatchCommand(UNDO_COMMAND, undefined)

    expect(getEditorDocument(editor)).toEqual(before)
    expect(
      editor.read(() =>
        $getRoot()
          .getAllTextNodes()
          .some((node) => $isTextNode(node) && node.hasFormat("italic"))
      )
    ).toBe(true)
  })
})
