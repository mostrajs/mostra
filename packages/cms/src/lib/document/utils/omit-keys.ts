/**
 * Copies a row without the given keys.
 *
 * @param row - The document or the block.
 * @param keys - The keys to leave out.
 * @returns The copy.
 */
export const omitKeys = (
  row: Record<string, unknown>,
  keys: string[]
): Record<string, unknown> =>
  Object.fromEntries(Object.entries(row).filter(([key]) => !keys.includes(key)))
