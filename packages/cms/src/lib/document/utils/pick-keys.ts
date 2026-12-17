/**
 * Copies the given keys a row holds.
 *
 * @param row - The document or the block.
 * @param keys - The keys to keep.
 * @returns The copy.
 */
export const pickKeys = (
  row: Record<string, unknown>,
  keys: string[]
): Record<string, unknown> =>
  Object.fromEntries(
    keys.filter((key) => key in row).map((key) => [key, row[key]])
  )
