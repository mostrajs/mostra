/**
 * Lists the ids a relationship field's value holds: the one id of a `belongsTo`, or each id of a
 * `manyToMany`'s list. An empty id and a value that is no id are left out.
 *
 * @param value - The field's value.
 * @returns The ids, empty for a field left out, `null` or empty.
 */
export const listHeldIds = (value: unknown): string[] => {
  const candidateIds = Array.isArray(value) ? value : [value]

  return candidateIds.filter(
    (id): id is string => typeof id === "string" && id !== ""
  )
}
