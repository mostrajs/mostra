/**
 * Tells whether a submitted block is a given stored one: the same id and the same type. A block without an
 * id is new, and so is one whose type changed.
 *
 * @param block - The submitted block.
 * @param stored - A stored block of the document.
 * @returns Whether a save keeps the stored block as this one.
 */
export const isStoredBlock = (
  block: Record<string, unknown>,
  stored: Record<string, unknown>
): boolean =>
  block.id !== undefined &&
  block.id === stored.id &&
  block.mostra_block_type === stored.mostra_block_type
