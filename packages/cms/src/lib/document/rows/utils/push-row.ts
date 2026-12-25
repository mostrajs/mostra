import type { RowCalls } from "../../admin-shared/types/document-write"
import { addCall } from "./add-call"

/**
 * Adds a row to the call of its model, opening the call when the model has none yet.
 *
 * @param calls - The calls of one kind.
 * @param serviceKey - The model's service key.
 * @param row - The row to write.
 */
export const pushRow = (
  calls: RowCalls,
  serviceKey: string,
  row: Record<string, unknown>
): void => {
  addCall(calls, serviceKey, () => ({ serviceKey, rows: [] })).rows.push(row)
}
