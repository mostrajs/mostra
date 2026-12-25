import { formatEntityName } from "../../model"
import type { RowIds } from "../admin-shared/types/document-write"

/**
 * Finds the rows a restore brought back that were not live before the delete. A generated `restore` walks the
 * cascades and revives every row under a root, whenever it was deleted, so a compensation soft-deletes these
 * again.
 *
 * A model `live` does not list is left out: its rows stay restored.
 *
 * @param restored - What a generated `restore` answered: the ids it brought back, per linkable key.
 * @param live - Per model, the ids that were live before the delete. A model with no live row is listed with
 * no ids, so every row of it that came back is found.
 * @returns Per model, the ids to soft-delete again. A model with none is left out.
 */
export const listRevivedRowIds = (
  restored: Record<string, string[]>,
  live: RowIds
): RowIds => {
  const revived: RowIds = []

  for (const { serviceKey, ids } of live) {
    // A restore answers by linkable key: `test_card_grid_id` for `TestCardGrid`.
    const restoredIds = restored[`${formatEntityName(serviceKey)}_id`] ?? []
    const revivedIds = restoredIds.filter((id) => !ids.includes(id))

    if (revivedIds.length) {
      revived.push({ serviceKey, ids: revivedIds })
    }
  }

  return revived
}
