import type { RichTextDocument, RichTextNode } from "../types/document"
/**
 * Tells whether a node holds text, itself or in any node under it. It walks with a stack, not by
 * recursion, as it runs on a submitted document before the check that limits its depth.
 *
 * @param root - The node.
 * @returns Whether a text node with text sits in it.
 */
const hasText = (root: RichTextNode): boolean => {
  const pending: unknown[] = [root]

  while (pending.length) {
    const node = pending.pop() as RichTextNode | null

    if (typeof node !== "object" || node === null) {
      continue
    }

    if (node.type === "text" && typeof node.text === "string" && node.text) {
      return true
    }

    if (Array.isArray(node.children)) {
      pending.push(...node.children)
    }
  }

  return false
}

/**
 * Tells whether a document holds no text: what an empty editor saves, an empty paragraph or line
 * breaks only included. A field stores such a document as `null`.
 *
 * @param document - The document, or nothing.
 * @returns Whether it is empty.
 */
export const isDocumentEmpty = (document: RichTextDocument | null): boolean =>
  !document || !hasText(document.root)
