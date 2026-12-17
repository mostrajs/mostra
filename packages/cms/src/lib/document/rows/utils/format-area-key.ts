/**
 * Names an area by its block and its own name, so the same area of two blocks is told apart.
 *
 * @param parentId - The id of the block with the area, or `null` for a document's own area.
 * @param name - The area's name.
 * @returns The key.
 */
export const formatAreaKey = (parentId: string | null, name: string): string =>
  `${parentId ?? ""}:${name}`
