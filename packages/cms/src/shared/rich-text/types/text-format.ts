/**
 * The features that add a text format, each with Lexical's name of its format, which is not always the
 * key: `inlineCode` adds `code`. The plugin's own names, as `./shared` imports no Lexical.
 */
export type RichTextTextFormatByKey = {
  bold: "bold"
  italic: "italic"
  underline: "underline"
  strikethrough: "strikethrough"
  inlineCode: "code"
  subscript: "subscript"
  superscript: "superscript"
}
