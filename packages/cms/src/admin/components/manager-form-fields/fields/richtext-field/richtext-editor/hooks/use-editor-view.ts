import type { EditorViewState } from "../types/editor-view"
import { createContext, useContext } from "react"

/**
 * The view of one editor, provided by `RichTextEditor` from `useEditorViewState`, so the toolbar and an
 * item read it without a prop every other item would carry.
 */
export const EditorViewContext = createContext<EditorViewState | null>(null)

/**
 * Reads the view of the editor the component sits in.
 *
 * @returns The view.
 * @throws When the component sits outside `RichTextEditor`.
 */
export const useEditorView = (): EditorViewState => {
  const state = useContext(EditorViewContext)

  if (!state) {
    throw new Error("useEditorView is used outside RichTextEditor")
  }

  return state
}
