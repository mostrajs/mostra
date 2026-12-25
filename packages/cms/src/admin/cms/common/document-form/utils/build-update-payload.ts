/**
 * Builds the body of a save: the values to send and the number of the version the form edits.
 *
 * @param documentValues - The values to send, the chosen files uploaded.
 * @param baseVersion - The number of the version the form edits, or `null` for a document without versions.
 * @returns The body.
 */
export const buildUpdatePayload = (
  documentValues: Record<string, unknown>,
  baseVersion: number | null
): Record<string, unknown> => ({
  ...documentValues,
  mostra_base_version: baseVersion,
})
