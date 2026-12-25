/** What a `richtext` field's config holds in `settings` for `RichTextInput`. */
export type RichTextInputSettings = {
  /** The name the editor is registered under. */
  editor: string
  /** The editor's own settings, which only the editor reads. */
  editorSettings: unknown
}
