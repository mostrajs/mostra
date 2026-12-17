import type { AnyField } from "../../field/types/field"
import type { ValidationScope } from "../../layout/types/validation-scope"
import { isFieldLeftEmpty } from "./is-field-left-empty"

/**
 * Tells whether every field of a validation scope is empty, as `isFieldLeftEmpty` decides it.
 *
 * @param scope - The scope.
 * @param fields - The document's fields.
 * @param document - The document's values.
 * @returns Whether the whole scope is left empty.
 */
export const isEmptyScope = (
  scope: ValidationScope,
  fields: AnyField[],
  document: Record<string, unknown>
): boolean =>
  fields
    .filter((field) => scope.names.includes(field.name))
    .every((field) => isFieldLeftEmpty(field, document[field.name]))
