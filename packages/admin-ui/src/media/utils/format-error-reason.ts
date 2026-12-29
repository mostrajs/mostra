/**
 * Writes what an upload threw as a sentence, to follow another one in a message.
 *
 * @param error - What the upload threw.
 * @returns Its message, ending with a period, or `undefined` when it has none.
 */
export const formatErrorReason = (error: unknown): string | undefined => {
  const message = (error as { message?: unknown } | null | undefined)?.message

  if (typeof message !== "string" || !message.trim()) {
    return undefined
  }

  const reason = message.trim()

  return /[.!?]$/.test(reason) ? reason : `${reason}.`
}
