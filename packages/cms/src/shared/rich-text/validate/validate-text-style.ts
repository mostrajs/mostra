import { pushError } from "./push-error"
import type { ValidationContext } from "./types/validation-context"
import type { NodePath } from "./types/validation-error"

/**
 * Checks a `style` or a `textStyle`, which must be empty: a field takes no inline CSS.
 *
 * @param context - The check, with its errors.
 * @param style - The value; nothing when the node leaves it out.
 * @param path - The node's path.
 */
export const validateTextStyle = (
  context: ValidationContext,
  style: unknown,
  path: NodePath
): void => {
  if (style !== undefined && style !== "") {
    pushError(context, path, "Remove the inline styles from the text")
  }
}
