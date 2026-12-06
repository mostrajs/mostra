import type { RichTextNode } from "../../types/document"

/** The key a host's component is found by: a node type of the format, or a text mark. */
export type RenderKey =
  | "paragraph"
  | "heading"
  | "quote"
  | "list"
  | "listitem"
  | "link"
  | "linebreak"
  | "horizontalRule"
  | "bold"
  | "italic"
  | "underline"
  | "strikethrough"
  | "subscript"
  | "superscript"
  | "inlineCode"

/** A text of the document, raw: an adapter or the HTML writer escapes it. */
export type RenderTextNode = {
  kind: "text"
  text: string
}

/** A node of the format, decided and made safe, ready for an adapter to map to its element. */
export type RenderElementNode = {
  kind: "element"
  /** The key a host's component is found by. */
  key: RenderKey
  /** The HTML element the plugin renders by default, always one of the plugin's own. */
  tag: string
  /** DOM attributes only, raw: an adapter or the HTML writer escapes them. */
  attributes: Record<string, string>
  children: RenderNode[]
  /** The stored node, for a host's component that needs more; a mark's is its text node. */
  node: RichTextNode
}

/** A node the renderer does not know, or one that breaks the format's shape: its children render. */
export type RenderUnknownNode = {
  kind: "unknown"
  node: RichTextNode
  children: RenderNode[]
}

/** A node of the render tree, which every adapter maps one to one. */
export type RenderNode = RenderTextNode | RenderElementNode | RenderUnknownNode
