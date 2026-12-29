import { findOwnErrorMessage } from "./find-own-error-message"

/**
 * Finds the message to show for a field: its own, the one a list has at its `root`, or the first one of
 * its items.
 *
 * @param error - The field's error, if any.
 * @returns The message, or `undefined` when the field has no error with a message.
 */
export const findFieldErrorMessage = (error: unknown): string | undefined => {
  if (!error || typeof error !== "object") {
    return undefined
  }

  const ownMessage =
    findOwnErrorMessage(error) ??
    findOwnErrorMessage((error as { root?: unknown }).root)

  if (ownMessage) {
    return ownMessage
  }

  for (const [key, itemError] of Object.entries(error)) {
    // `ref` is the field's element, which is no error.
    const itemMessage =
      key === "ref" ? undefined : findFieldErrorMessage(itemError)

    if (itemMessage) {
      return itemMessage
    }
  }

  return undefined
}
