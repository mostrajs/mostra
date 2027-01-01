import { MAX_DEPTH } from "../constants/max-depth"
import type { RichTextNode } from "../types/document"
import { isDocument } from "./is-document"
import { isRichTextNode } from "./is-rich-text-node"

/**
 * Lists the nodes a node holds. It skips a value that is no node, and gives none past `MAX_DEPTH`.
 *
 * @param node - The node.
 * @param depth - The node's depth under the root.
 * @returns The nodes, in order.
 */
const listChildNodes = (node: RichTextNode, depth: number): RichTextNode[] =>
  Array.isArray(node.children) && depth < MAX_DEPTH
    ? node.children.filter(isRichTextNode)
    : []

/**
 * Writes the text an inline node holds: the text of a text or a tab, a line break, or a link's text.
 *
 * @param node - The node.
 * @param depth - The node's depth under the root.
 * @returns Its text.
 */
const formatInlineText = (node: RichTextNode, depth: number): string => {
  if (node.type === "text" || node.type === "tab") {
    return typeof node.text === "string" ? node.text : ""
  }

  if (node.type === "linebreak") {
    return "\n"
  }

  return listChildNodes(node, depth)
    .map((child) => formatInlineText(child, depth + 1))
    .join("")
}

/**
 * Writes the lines of a list item: its own text, then the lines of the lists nested in it.
 *
 * @param item - The list item.
 * @param depth - The item's depth under the root.
 * @returns Its lines.
 */
const formatListItemLines = (item: RichTextNode, depth: number): string[] => {
  const children = listChildNodes(item, depth)
  const text = children
    .filter(({ type }) => type !== "list")
    .map((child) => formatInlineText(child, depth + 1))
    .join("")
  const nestedLines = children
    .filter(({ type }) => type === "list")
    .flatMap((list) => formatBlockLines(list, depth + 1))

  // An item holding only a nested list has no line of its own.
  return text || !nestedLines.length ? [text, ...nestedLines] : nestedLines
}

/**
 * Writes the lines of a block: one for a paragraph, a heading or a quote, one per item of a list, a
 * nested list's items included.
 *
 * @param node - The block.
 * @param depth - The block's depth under the root.
 * @returns Its lines.
 */
const formatBlockLines = (node: RichTextNode, depth: number): string[] => {
  if (node.type === "list") {
    return listChildNodes(node, depth).flatMap((item) =>
      formatBlockLines(item, depth + 1)
    )
  }

  if (node.type === "listitem") {
    return formatListItemLines(node, depth)
  }

  return [formatInlineText(node, depth)]
}

/**
 * Writes a document's text without its formatting, one line per block and per list item. It never
 * throws: it skips what is not a node and the nodes deeper than `MAX_DEPTH`.
 *
 * @param document - The document, or any value in its place.
 * @returns The text; an empty one for a value that is no document.
 */
export const formatPlainText = (document: unknown): string =>
  isDocument(document)
    ? listChildNodes(document.root, 0)
        .flatMap((block) => formatBlockLines(block, 1))
        .join("\n")
    : ""
