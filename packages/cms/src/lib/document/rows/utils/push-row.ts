import type { RowCalls } from "../../admin-shared/types/document-write"
import { addCall } from "./add-call"

/**
 * Adds a row to the call of its model, opening the call when the model has none yet.
 *
 * @param calls - The calls of one kind.
 * @param key - The model's service key.
 * @param row - The row to write.
 */
export const pushRow = (
  calls: RowCalls,
  key: string,
  row: Record<string, unknown>
): void => {
  addCall(calls, key, () => ({ key, rows: [] })).rows.push(row)
}
