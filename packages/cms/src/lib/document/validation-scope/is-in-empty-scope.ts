import type { AnyField } from "../../field/types/field"
import type { ValidationScope } from "../../layout/types/validation-scope"
import { findOptionalScope } from "./find-optional-scope"
import { isEmptyScope } from "./is-empty-scope"

/**
 * Tells whether a field is in an optional validation scope whose fields are all empty, as `isEmptyScope`
 * decides it, so a save does not require the field.
 *
 * @param scopes - The document's validation scopes.
 * @param fields - The document's fields.
 * @param name - The field's name.
 * @param document - The document's values.
 * @returns Whether the whole scope is left empty.
 */
export const isInEmptyScope = (
  scopes: ValidationScope[],
  fields: AnyField[],
  name: string,
  document: Record<string, unknown>
): boolean => {
  const scope = findOptionalScope(scopes, [name])

  return scope !== undefined && isEmptyScope(scope, fields, document)
}
