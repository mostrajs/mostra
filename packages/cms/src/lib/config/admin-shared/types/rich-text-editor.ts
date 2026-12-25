/**
 * How the CMS reads the documents of a rich text editor. The server and the Admin run the same functions, so
 * they import nothing of Medusa or React. They are pure, and none throws on a value it cannot read.
 *
 * They are written as methods, so TypeScript lets an editor narrow `document` and `settings` to its own types.
 */
export type RichTextFormat<TSettings = unknown> = {
  /**
   * Reads what a column holds as a document: the document's JSON, a document already parsed, or a plain text
   * from before the field was rich text.
   *
   * @param value - The value.
   * @returns The document, or `null` for an empty value and one that cannot be read.
   */
  parse(value: unknown): object | null
  /**
   * Tells whether a value has the shape of a document. What the document holds is not checked.
   *
   * @param value - The value.
   * @returns Whether it is a document.
   */
  isDocument(value: unknown): boolean
  /**
   * Tells whether a document counts as an empty field, which the column stores as `null`.
   *
   * @param document - A document, as `isDocument` says.
   * @returns Whether it is empty.
   */
  isEmpty(document: object): boolean
  /**
   * Finds what the field refuses in a value sent as a document.
   *
   * @param document - The value, which may be no document.
   * @param settings - The field's settings, as `prepareSettings` returned them.
   * @returns The message of the first error, or `undefined` for a document the field takes.
   */
  findError(document: unknown, settings: TSettings): string | undefined
  /**
   * Writes a document's text without its formatting, one line per block.
   *
   * @param document - The document.
   * @returns The text.
   */
  formatPlainText(document: object): string
}

/** What `prepareSettings` of an editor gets. */
export type RichTextSettingsInput<TSettings = unknown> = {
  /**
   * The settings of the config's `editor`, for the editor of a field. Left out for the config's own editor, and
   * when the config has none or one of another name.
   */
  rootSettings?: TSettings
}

/**
 * A rich text editor, as its package gives it to the config: `editor: lexicalEditor()`. Its `format` runs on the
 * server and in the Admin, where the package registers the format and the input under the same `name`, with
 * `defineRichTextEditor` from `@mostrajs/cms/admin-extensions`.
 */
export type RichTextEditor<TSettings = unknown> = {
  /** The name the Admin registers the editor under, such as `lexical`. */
  name: string
  format: RichTextFormat<TSettings>
  /**
   * Resolves the editor's options to plain JSON, once per field, when Medusa starts.
   *
   * @param input - The settings of the config's editor, which a field's editor may extend.
   * @returns The settings.
   * @throws An `Error` with a message for the developer. The CMS adds the field's place to it.
   */
  prepareSettings(input: RichTextSettingsInput<TSettings>): TSettings
}

/** An editor with its options resolved. */
export type PreparedRichTextEditor = Pick<RichTextEditor, "name" | "format"> & {
  settings: unknown
}
