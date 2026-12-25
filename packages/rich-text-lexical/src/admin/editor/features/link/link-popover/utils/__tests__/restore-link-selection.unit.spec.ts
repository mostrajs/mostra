import { buildEditorFromExtensions } from "@lexical/extension"
import { $createLinkNode } from "@lexical/link"
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isTextNode,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
} from "lexical"
import { DEFAULT_FEATURES } from "../../../../../../../../../../../shared/rich-text/features/constants/default-features"
import { buildFieldEditorExtension } from "../../../../../extensions/build-field-editor-extension"
import { $restoreLinkSelection } from "../restore-link-selection"

/**
 * Builds an editor holding "Call us" then a link "Hot line", with the caret inside the link's text.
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
      const linkText = $createTextNode("Hot line")

      $getRoot()
        .clear()
        .append(
          $createParagraphNode().append(
            $createTextNode("Call us "),
            $createLinkNode("https://example.com").append(linkText)
          )
        )
      linkText.select(2, 2)
    },
    { discrete: true }
  )

  return editor
}

describe("$restoreLinkSelection", () => {
  it("puts back a caret saved in a link as the whole link", () => {
    const editor = buildEditor()
    let saved: BaseSelection | null = null

    editor.update(
      () => {
        saved = $getSelection()?.clone() ?? null
        $setSelection(null)
        $restoreLinkSelection(saved)
      },
      { discrete: true }
    )

    editor.read(() =>
      expect($getSelection()?.getTextContent()).toBe("Hot line")
    )
  })

  it("puts back a range as it was", () => {
    const editor = buildEditor()

    editor.update(
      () => {
        const text = $getRoot().getFirstDescendant()

        if ($isTextNode(text)) {
          text.select(0, 4)
        }
        const saved = $getSelection()?.clone() ?? null

        $setSelection(null)
        $restoreLinkSelection(saved)
      },
      { discrete: true }
    )

    editor.read(() => expect($getSelection()?.getTextContent()).toBe("Call"))
  })

  it("clears the selection when none was saved", () => {
    const editor = buildEditor()

    editor.update(() => $restoreLinkSelection(null), { discrete: true })

    editor.read(() => expect($getSelection()).toBeNull())
  })
})
