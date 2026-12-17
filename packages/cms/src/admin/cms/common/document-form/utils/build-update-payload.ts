/**
 * Builds the body of a save: the values to send and the number of the version the form edits.
 *
 * @param values - The values to send, the chosen files uploaded.
 * @param baseVersion - The number of the version the form edits, or `null` for a document without versions.
 * @returns The body.
 */
export const buildUpdatePayload = (
  values: Record<string, unknown>,
  baseVersion: number | null
): Record<string, unknown> => ({
  ...values,
  mostra_base_version: baseVersion,
})
