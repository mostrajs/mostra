import type { DocumentWrite } from "../../admin-shared/types/document-write"
import { addCall } from "./add-call"

/**
 * Adds an id to the delete call of its model, opening the call when the model has none yet.
 *
 * @param calls - The delete calls.
 * @param serviceKey - The model's service key.
 * @param id - The id to soft-delete.
 */
export const pushDeletedId = (
  calls: DocumentWrite["delete"],
  serviceKey: string,
  id: string
): void => {
  addCall(calls, serviceKey, () => ({ serviceKey, ids: [] })).ids.push(id)
}
