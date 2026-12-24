/**
 * Turns the values of a write into what the generated create or update takes for each `manyToMany`: the
 * list of ids under the relation, in place of its key of ids, so Medusa adds and removes the pivot rows.
 * An empty value clears the relation. A key the values leave out stays out, and the relation as stored.
 *
 * @param idsKeyRelations - The relation of each key of ids, from the collection's `idsKeyRelations`.
 * @param columnValues - The values, by column or key.
 * @returns A copy of the values, each key of ids under its relation.
 */
export const prepareManyToManyWrite = (
  idsKeyRelations: Record<string, string>,
  columnValues: Record<string, unknown>
): Record<string, unknown> => {
  const row = { ...columnValues }

  for (const [idsKey, relation] of Object.entries(idsKeyRelations)) {
    if (!(idsKey in row)) {
      continue
    }

    row[relation] = row[idsKey] ?? []
    delete row[idsKey]
  }

  return row
}
