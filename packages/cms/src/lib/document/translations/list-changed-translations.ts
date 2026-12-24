import { deepEqualObj } from "@medusajs/framework/utils"
import type { DocumentTranslations } from "../admin-shared/types/document-translations"
import { formatDraftField } from "./utils/draft-field"

/**
 * Names the fields whose translation differs between two states of a language, as `<row id>.<field>`.
 * Both are normalized, so a field left out counts as an empty one.
 *
 * @param snapshot - The new state.
 * @param previous - The state it is compared with.
 * @returns The names, in the order of the rows and their fields.
 */
export const listChangedTranslations = (
  snapshot: DocumentTranslations,
  previous: DocumentTranslations
): string[] =>
  listTranslatedRowIds(snapshot, previous).flatMap((rowId) =>
    listChangedRowFields(rowId, snapshot[rowId] ?? {}, previous[rowId] ?? {})
  )

/**
 * Lists the ids of the rows either state of a language translates, once each.
 *
 * @param snapshot - The new state.
 * @param previous - The state it is compared with.
 * @returns The row ids.
 */
const listTranslatedRowIds = (
  snapshot: DocumentTranslations,
  previous: DocumentTranslations
): string[] => [
  ...new Set([...Object.keys(snapshot), ...Object.keys(previous)]),
]

/**
 * Names the changed fields of one row.
 *
 * @param rowId - The row's id.
 * @param values - Its new values.
 * @param previousValues - Its values before.
 * @returns The names of the fields whose value differs.
 */
const listChangedRowFields = (
  rowId: string,
  values: Record<string, unknown>,
  previousValues: Record<string, unknown>
): string[] => {
  const names = new Set([
    ...Object.keys(values),
    ...Object.keys(previousValues),
  ])

  return [...names]
    .filter(
      (name) =>
        !deepEqualObj(values[name] ?? null, previousValues[name] ?? null)
    )
    .map((name) => formatDraftField(rowId, name))
}
