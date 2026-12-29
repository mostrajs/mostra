/**
 * Finds the message of an error at a path of a form. A field named `message` has its own error under that
 * key, so only a text is a message.
 *
 * @param error - The error at the path, if any.
 * @returns The message, or `undefined` when only the fields under the path have errors.
 */
export const findOwnErrorMessage = (error: unknown): string | undefined => {
  const message = (error as { message?: unknown } | null | undefined)?.message

  return typeof message === "string" ? message : undefined
}
