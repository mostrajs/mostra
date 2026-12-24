import { buildEditorFromExtensions } from "@lexical/extension"
import { $isHeadingNode, $isQuoteNode } from "@lexical/rich-text"
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $setSelection,
  type LexicalEditor,
} from "lexical"
import { DEFAULT_FEATURES } from "../../../../../../../../../../shared/rich-text/features/constants/default-features"
import { buildFieldEditorExtension } from "../../../../extensions/build-field-editor-extension"
import { $applyBlockType } from "../apply-block-type"

/**
 * Builds an editor holding one paragraph of text, all of it selected.
 *
 * @returns The editor.
 */
const buildEditor = (): LexicalEditor => {
  const editor = buildEditorFromExtensions(
    buildFieldEditorExtension({
      name: "body",
      settings: { features: DEFAULT_FEATURES },
    })
  )

  editor.update(
    () => {
      const text = $createTextNode("Hot")

      $getRoot().clear().append($createParagraphNode().append(text))
      text.select(0, 3)
    },
    { discrete: true }
  )

  return editor
}

describe("$applyBlockType", () => {
  it("turns the selected paragraph into a heading of the level, keeping its text", () => {
    const editor = buildEditor()

    editor.update(() => $applyBlockType("h3"), { discrete: true })

    editor.read(() => {
      const block = $getRoot().getFirstChild()

      expect($isHeadingNode(block) && block.getTag()).toBe("h3")
      expect(block?.getTextContent()).toBe("Hot")
    })
  })

  it("turns the selected paragraph into a quote", () => {
    const editor = buildEditor()

    editor.update(() => $applyBlockType("quote"), { discrete: true })

    editor.read(() =>
      expect($isQuoteNode($getRoot().getFirstChild())).toBe(true)
    )
  })

  it("changes nothing without a range selection", () => {
    const editor = buildEditor()

    editor.update(
      () => {
        $setSelection(null)
        $applyBlockType("h2")
      },
      { discrete: true }
    )

    editor.read(() =>
      expect($getRoot().getFirstChild()?.getType()).toBe("paragraph")
    )
  })
})
