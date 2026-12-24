import { hasControlCharacters } from "../../sanitize/has-control-characters"
import { pushError } from "./push-error"
import type { ValidationContext } from "./types/validation-context"
import { validateTextFormat } from "./validate-text-format"
import { validateTextStyle } from "./validate-text-style"
import { CONTROL_CHARACTERS_MESSAGE } from "../../sanitize/constants/control-characters"
import { UNREADABLE_NODE_MESSAGE } from "../constants/unreadable-node"
import type { RichTextNode } from "../types/document"
import type { NodePath } from "./types/validation-error"

/**
 * Checks a text node: a text without control characters, the formats of the field's features only, and
 * no inline CSS.
 *
 * @param context - The check, with its errors.
 * @param node - The text node.
 * @param path - Its path.
 */
export const validateTextNode = (
  context: ValidationContext,
  node: RichTextNode,
  path: NodePath
): void => {
  if (typeof node.text !== "string") {
    pushError(context, path, UNREADABLE_NODE_MESSAGE)
    return
  }

  if (hasControlCharacters(node.text, { multiline: true })) {
    pushError(context, path, CONTROL_CHARACTERS_MESSAGE)
  }

  validateTextFormat(context, node.format, path)
  validateTextStyle(context, node.style, path)
}
