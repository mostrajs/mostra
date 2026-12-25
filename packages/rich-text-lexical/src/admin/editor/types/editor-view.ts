/** What the editor shows: its rich text, or the text area of the Markdown view. */
export type EditorView = "richText" | "markdown"

/** The view one editor shows, and the Markdown view's text. */
export type EditorViewState = {
  view: EditorView
  /** The text area's text while the Markdown view is open; `null` in rich text. */
  markdown: string | null
  /**
   * Opens the Markdown view with a text, or changes its text; `null` leaves it for rich text. It only
   * holds the state: the caller writes the document, which sits in the editor.
   *
   * @param markdown - The text area's text, or `null` for rich text.
   */
  setMarkdown: (markdown: string | null) => void
}
