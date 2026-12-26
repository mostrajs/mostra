/**
 * A node of a rich text document, as Lexical serializes it: its `type`, the keys of that type, and the
 * nodes it holds when it is an element.
 */
export type RichTextNode = {
  type: string
  children?: RichTextNode[]
  [key: string]: unknown
}

/** A rich text document, as Lexical serializes its editor's state. */
export type RichTextDocument = {
  root: RichTextNode & { type: "root"; children: RichTextNode[] }
}
