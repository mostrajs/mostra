import { EDITOR_FEATURES } from "../../features/editor-features"
import type { EditorItem, EditorItemContext } from "../../types/editor-item"
import { BlockTypeMenu } from "../block-type-menu"
import { HistoryButtons } from "../history-buttons"
import { buildBlockTypeOptions } from "./build-block-type-options"

/** The core's items, which every field's toolbar starts with: undo and redo, and the block type menu. */
const CORE_ITEMS: EditorItem[] = [
  {
    key: "history",
    placement: "toolbar",
    Component: HistoryButtons,
  },
  {
    key: "blockType",
    placement: "toolbar",
    isShown: ({ settings, selection }) =>
      buildBlockTypeOptions(settings, selection.block).visible,
    Component: BlockTypeMenu,
  },
]

/**
 * Lists the editor's items that show, in their order: the core's undo, redo and block type menu, each
 * as its `isShown` decides, then the items of the registered features, in the registry's order. A
 * feature's item shows when the field has the feature, or when `isInSelection` holds, so a stored
 * document can be cleaned up in a field without it.
 *
 * @param context - The field's settings, the selection and the view.
 * @returns The items, for the toolbar and its "Actions" menu.
 */
export const listEditorItems = (context: EditorItemContext): EditorItem[] => {
  const { settings, selection } = context

  return [
    ...CORE_ITEMS.filter((item) => item.isShown?.(context) ?? true),
    ...Object.values(EDITOR_FEATURES).flatMap(({ key, items = [] }) => {
      const hasFeature = settings.features.some(
        (feature) => feature.key === key
      )

      return items.filter(
        (item) => hasFeature || item.isInSelection?.(selection)
      )
    }),
  ]
}
