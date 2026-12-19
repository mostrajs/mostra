import type { StoreSelection } from "../types/store-selection"

/**
 * Turns a document as `query.graph` reads it into what the CMS answers for each `manyToMany`: the ids
 * under its key of ids, sorted, in place of the relation's rows. A relation the read did not load is left
 * as it is.
 *
 * With a store selection, a key of ids is filled only when the selection names it, and the relation's rows
 * stay when the selection names the relation, such as `tags.name`. Without one, as the Admin reads, every
 * loaded relation becomes its key of ids.
 *
 * The ids are sorted, as the pivot keeps no order, so two reads of one document answer the same list.
 *
 * @param idsKeyRelations - The relation of each key of ids, from the collection's `idsKeyRelations`.
 * @param row - The document as read, each loaded relation a list of rows with their `id`.
 * @param selection - What the store answers, from `buildStoreSelection`; none for a read of the whole document.
 * @returns A copy of the document, each loaded relation under its key of ids, or kept as selected.
 */
export const prepareManyToManyRead = <TRow extends Record<string, unknown>>(
  idsKeyRelations: Record<string, string>,
  row: TRow,
  selection?: Pick<StoreSelection, "columns" | "relations">
): TRow => {
  const document: Record<string, unknown> = { ...row }

  for (const [idsKey, relation] of Object.entries(idsKeyRelations)) {
    if (!Array.isArray(document[relation])) {
      continue
    }

    const relatedRows = document[relation] as { id: string }[]

    if (!selection || selection.columns.includes(idsKey)) {
      document[idsKey] = relatedRows.map(({ id }) => id).sort()
    }

    if (!selection?.relations[relation]) {
      delete document[relation]
    }
  }

  return document as TRow
}
