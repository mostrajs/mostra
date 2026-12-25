import { buildEditorFromExtensions } from "@lexical/extension"
import { ListExtension } from "@lexical/list"
import { RichTextExtension } from "@lexical/rich-text"
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  configExtension,
  defineExtension,
  type ElementNode,
  type LexicalEditor,
} from "lexical"
import type { ResolvedRichTextFeature } from "../../../../../../../../../../shared/rich-text/types/feature"
import { listFeatureMarkdownTransformers } from "../../../utils/list-feature-markdown-transformers"
import { MarkdownShortcutsExtension } from "../markdown-shortcuts-extension"

/**
 * Builds an editor with the shortcuts of the given features, holding one empty paragraph with the caret
 * in it.
 *
 * @param features - The field's features.
 * @returns The editor.
 */
const buildEditor = (features: ResolvedRichTextFeature[]): LexicalEditor => {
  const editor = buildEditorFromExtensions(
    defineExtension({
      name: "test",
      dependencies: [
        RichTextExtension,
        ListExtension,
        configExtension(MarkdownShortcutsExtension, {
          transformers: listFeatureMarkdownTransformers({ features }),
        }),
      ],
    })
  )

  editor.update(
    () => {
      const paragraph = $createParagraphNode()

      $getRoot().clear().append(paragraph)
      paragraph.select()
    },
    { discrete: true }
  )

  return editor
}

/**
 * Types text one character at a time, as a person does, then lets the shortcuts' updates run.
 *
 * @param editor - The editor.
 * @param text - What to type.
 */
const typeText = async (editor: LexicalEditor, text: string) => {
  for (const character of text) {
    editor.update(
      () => {
        const selection = $getSelection()

        if ($isRangeSelection(selection)) {
          selection.insertText(character)
        }
      },
      { discrete: true }
    )
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}

/**
 * Reads the type of the root's first block, with its tag for a heading.
 *
 * @param editor - The editor.
 * @returns The block's type, such as `heading:h2` or `paragraph`.
 */
const readFirstBlock = (editor: LexicalEditor): string =>
  editor.getEditorState().read(() => {
    const block = $getRoot().getFirstChild()

    if (!$isElementNode(block)) {
      return "none"
    }

    return block.getType() === "heading"
      ? `heading:${(block as ElementNode & { getTag: () => string }).getTag()}`
      : block.getType()
  })

describe("MarkdownShortcutsExtension", () => {
  it("turns ## into a heading of a level the field offers", async () => {
    const editor = buildEditor([
      { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
    ])

    await typeText(editor, "## ")

    expect(readFirstBlock(editor)).toBe("heading:h2")
  })

  it("leaves # as text when the field does not offer h1", async () => {
    const editor = buildEditor([
      { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
    ])

    await typeText(editor, "# ")

    expect(readFirstBlock(editor)).toBe("paragraph")
  })

  it("turns > into a quote only in a field with blockquote", async () => {
    const withQuote = buildEditor([{ key: "blockquote", props: {} }])
    const withoutQuote = buildEditor([{ key: "bold", props: {} }])

    await typeText(withQuote, "> ")
    await typeText(withoutQuote, "> ")

    expect(readFirstBlock(withQuote)).toBe("quote")
    expect(readFirstBlock(withoutQuote)).toBe("paragraph")
  })

  it("turns - into a bulleted list", async () => {
    const editor = buildEditor([{ key: "unorderedList", props: {} }])

    await typeText(editor, "- ")

    expect(readFirstBlock(editor)).toBe("list")
  })
})
