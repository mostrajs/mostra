/**
 * Names an area by what holds it, so the same area of two blocks is told apart.
 *
 * @param parentId - The id of the block holding the area, or `null` for a document's own area.
 * @param name - The area's name.
 * @returns The key.
 */
export const formatAreaKey = (parentId: string | null, name: string): string =>
  `${parentId ?? ""}:${name}`
