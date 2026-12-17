import { isRecord } from "../../object/is-record"
import type { RichTextDocument } from "../types/document"

/**
 * Tells whether a value has the shape of a rich text document: an object whose `root` is a node of type
 * `root` with a list of children. The nodes inside are not checked.
 *
 * @param value - The value.
 * @returns Whether it is a document.
 */
export const isDocument = (value: unknown): value is RichTextDocument => {
  if (!isRecord(value)) {
    return false
  }

  const { root } = value

  return isRecord(root) && root.type === "root" && Array.isArray(root.children)
}
