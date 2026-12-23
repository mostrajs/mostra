/**
 * Formats the name a language's draft gives a field it changed: `<row id>.<field>`.
 *
 * @param rowId - The row's id, which holds no dot.
 * @param field - The field's name.
 * @returns The name.
 */
export const formatDraftField = (rowId: string, field: string): string =>
  `${rowId}.${field}`

/**
 * Parses a draft field's name back into its row id and its field, as `formatDraftField` wrote them. The
 * first dot ends the row id.
 *
 * @param name - The name, as `<row id>.<field>`.
 * @returns The row id and the field.
 */
export const parseDraftField = (name: string): [string, string] => {
  const dot = name.indexOf(".")

  return [name.slice(0, dot), name.slice(dot + 1)]
}
