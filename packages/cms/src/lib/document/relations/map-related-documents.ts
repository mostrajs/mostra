/**
 * Turns each document a relation holds in a read: the one document of a `belongsTo`, or each of a list.
 * `null`, a `belongsTo` without its document, stays as it is.
 *
 * @param value - The relation's value in the read document.
 * @param mapDocument - Turns one related document.
 * @returns The value with each related document turned.
 */
export const mapRelatedDocuments = (
  value: unknown,
  mapDocument: (document: Record<string, unknown>) => Record<string, unknown>
): unknown => {
  if (Array.isArray(value)) {
    return value.map(mapDocument)
  }

  if (value === null || typeof value !== "object") {
    return value
  }

  return mapDocument(value as Record<string, unknown>)
}
