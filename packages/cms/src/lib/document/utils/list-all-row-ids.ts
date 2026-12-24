import type { RowIds } from "../admin-shared/types/document-write"

/**
 * Lists the ids of every model's rows in one list.
 *
 * @param rowIds - The ids, per model.
 * @returns The ids, model after model.
 */
export const listAllRowIds = (rowIds: RowIds): string[] =>
  rowIds.flatMap(({ ids }) => ids)
