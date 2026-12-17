import { isDefaultValue } from "../../field/default-value/utils/is-default-value"
import { isFilled } from "../../field/utils/is-filled"
import type { AnyField } from "../../field/types/field"
import type { ValidationScope } from "../../layout/types/validation-scope"

/**
 * Tells whether every field of a validation scope is empty. A field with its `defaultValue` counts as
 * empty, as a new document gets the value when nobody filled the field in. A switch that is off counts as
 * empty too, as it has no other empty state.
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
    .every((field) => {
      const value = document[field.name]

      return (
        !isFilled(field, value) ||
        isDefaultValue(field, value) ||
        (field.kind === "boolean" && value === false)
      )
    })
