import type { RichTextNode } from "../types/document"
import { isRecord } from "./is-record"

/**
 * Tells whether a stored value is a node of a document that can be read: an object with a text `type`.
 *
 * @param value - The value.
 * @returns Whether it is a node.
 */
export const isRichTextNode = (value: unknown): value is RichTextNode =>
  isRecord(value) && typeof value.type === "string"
