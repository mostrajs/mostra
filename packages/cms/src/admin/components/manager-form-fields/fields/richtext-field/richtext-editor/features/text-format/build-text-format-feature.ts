import { createElement } from "react"
import type { EditorItemProps } from "../../types/editor-item"
import type {
  TextFormatButtonSpec,
  TextFormatKey,
} from "../../types/text-format"
import type { EditorFeature } from "../types/editor-feature"
import { TextFormatButton } from "./text-format-button"

/** What a text format feature brings beside its button. */
type TextFormatFeatureParts<TKey extends TextFormatKey> = Omit<
  EditorFeature<TKey>,
  "key" | "items"
>

/**
 * Builds a text format feature's entry: its button in the toolbar's `format` group, shown when the
 * field has the feature or the selection has the format, so a stored format can be removed, and the
 * parts it brings beside it.
 *
 * @param formatButton - The feature's key, and how its button shows the format.
 * @param parts - Its theme, styles and Markdown.
 * @returns The entry.
 */
export const buildTextFormatFeature = <TKey extends TextFormatKey>(
  formatButton: TextFormatButtonSpec & { key: TKey },
  parts: TextFormatFeatureParts<TKey> = {}
): EditorFeature<TKey> => ({
  key: formatButton.key,
  ...parts,
  items: [
    {
      key: formatButton.key,
      placement: "toolbar",
      group: "format",
      isInSelection: (selection) => selection.formats[formatButton.key],
      // The item's component, bound to its format.
      Component: (props: EditorItemProps) =>
        createElement(TextFormatButton, { ...props, formatButton }),
    },
  ],
})
