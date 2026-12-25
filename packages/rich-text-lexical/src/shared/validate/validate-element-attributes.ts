import { pushError } from "./push-error"
import type { ValidationContext } from "./types/validation-context"
import { validateTextFormat } from "./validate-text-format"
import { validateTextStyle } from "./validate-text-style"
import type { RichTextNode } from "../types/document"
import type { NodePath } from "./types/validation-error"

/**
 * Checks what every element carries: no alignment, no indent outside a list item, whose indent nests a
 * list, and the format and style of the text typed next within the field's features.
 *
 * @param context - The check, with its errors.
 * @param node - The element.
 * @param path - Its path.
 */
export const validateElementAttributes = (
  context: ValidationContext,
  node: RichTextNode,
  path: NodePath
): void => {
  if (node.format !== undefined && node.format !== "") {
    pushError(context, path, "Remove the text alignment")
  }

  const indent = node.indent

  if (
    indent !== undefined &&
    indent !== 0 &&
    !(
      node.type === "listitem" &&
      Number.isInteger(indent) &&
      (indent as number) > 0
    )
  ) {
    pushError(context, path, "Remove the indent")
  }

  validateTextFormat(context, node.textFormat, path)
  validateTextStyle(context, node.textStyle, path)
}
