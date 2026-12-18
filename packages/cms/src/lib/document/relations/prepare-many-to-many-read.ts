/**
 * Turns a document as `query.graph` reads it into what the CMS answers for each `manyToMany`: the ids
 * under its key of ids, sorted, in place of the relation's rows. A relation the read did not load is left
 * as it is.
 *
 * The ids are sorted, as the pivot keeps no order, so two reads of one document answer the same list.
 *
 * @param idsKeyRelations - The relation of each key of ids, from the collection's `idsKeyRelations`.
 * @param row - The document as read, each loaded relation a list of rows with their `id`.
 * @returns A copy of the document, each loaded relation under its key of ids.
 */
export const prepareManyToManyRead = <TRow extends Record<string, unknown>>(
  idsKeyRelations: Record<string, string>,
  row: TRow
): TRow => {
  const document: Record<string, unknown> = { ...row }

  for (const [idsKey, relation] of Object.entries(idsKeyRelations)) {
    if (!Array.isArray(document[relation])) {
      continue
    }

    const relatedRows = document[relation] as { id: string }[]

    document[idsKey] = relatedRows.map(({ id }) => id).sort()
    delete document[relation]
  }

  return document as TRow
}
