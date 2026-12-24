/** Where a node sits in its document, as an error names it. */
export type NodePath = RichTextError["path"]

/** Why a document is refused, at the node that breaks a rule. */
export type RichTextError = {
  /** The keys from the document to the node, e.g. `["root", "children", 0]`. */
  path: (string | number)[]
  message: string
}
