import { useMemo, useState } from "react"
import type { EditorViewState } from "../types/editor-view"

/**
 * Holds the view one editor shows: rich text when it mounts, the Markdown view while it holds a text.
 * The editor provides the result through `EditorViewContext`.
 *
 * @returns The view, the Markdown view's text, and its setter, which keeps its identity.
 */
export const useEditorViewState = (): EditorViewState => {
  const [markdown, setMarkdown] = useState<string | null>(null)

  return useMemo(
    () => ({
      view: markdown === null ? "richText" : "markdown",
      markdown,
      setMarkdown,
    }),
    [markdown]
  )
}
