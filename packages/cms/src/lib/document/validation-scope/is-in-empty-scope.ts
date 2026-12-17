import { isDefaultValue } from "../../field/default-value/utils/is-default-value"
import { isFilled } from "../../field/utils/is-filled"
import type { AnyField } from "../../field/types/field"
import type { ValidationScope } from "../../layout/types/validation-scope"

/**
 * Tells whether a field is in an optional validation scope whose fields are all empty, so a save does
 * not require it. A field with its `defaultValue` counts as empty, as a new document gets the value when
 * nobody filled the field in. A switch that is off counts as empty too, as it has no other empty state.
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
  const scope = scopes.find(
    ({ names, optional }) => optional && names.includes(name)
  )

  return (
    scope !== undefined &&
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
  )
}
