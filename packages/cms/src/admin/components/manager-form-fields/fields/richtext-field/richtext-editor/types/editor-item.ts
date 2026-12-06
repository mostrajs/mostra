import type { ComponentType } from "react"
import type { RichTextSettings } from "../../../../../../../shared/rich-text/types/settings"
import type { EditorView } from "./editor-view"
import type { SelectionState } from "./selection-state"

/** What decides whether an editor item shows. */
export type EditorItemContext = {
  /** The field's features, each with its options. */
  settings: RichTextSettings
  /** What the selection holds. */
  selection: SelectionState
  /** The view the editor shows. */
  view: EditorView
}

/** What every editor item gets. */
export type EditorItemProps = EditorItemContext & {
  /** Set by the toolbar or the menu: outside the item's views, or in a disabled field. */
  disabled?: boolean
}

/**
 * An item of the editor: a control of the toolbar, or an entry of the "Actions" menu. A feature's item
 * shows when the field has its feature or `isInSelection` holds, so a stored document can be cleaned
 * up (`listEditorItems`). The toolbar and the menu render every item the same way, in its order, and
 * work out `disabled` for it.
 */
export type EditorItem = {
  /** Unique among the editor's items. */
  key: string
  /** Where it shows: the toolbar, or the "Actions" menu. */
  placement: "toolbar" | "actions"
  /**
   * The toolbar group it joins, such as `format` for each text format; the toolbar draws a separator
   * between two groups. An item without one is a group of its own.
   */
  group?: string
  /** The views it works in. In any other view it shows disabled. Rich text alone when left out. */
  views?: EditorView[]
  /**
   * Whether it works in a disabled field: in every view, as full screen does, or in the views listed,
   * as the way back from the Markdown view does.
   */
  readOnly?: boolean | EditorView[]
  /**
   * Whether a feature's item shows in a field without the feature: the selection holds what the item
   * sets, such as its format. It never does when left out.
   *
   * @param selection - What the selection holds.
   * @returns Whether to render the item.
   */
  isInSelection?: (selection: SelectionState) => boolean
  /**
   * Whether an item of the editor's core shows, for the field, the selection and the view. It always
   * shows when left out.
   *
   * @param context - The field's settings, the selection and the view.
   * @returns Whether to render the item.
   */
  isShown?: (context: EditorItemContext) => boolean
  Component: ComponentType<EditorItemProps>
}
