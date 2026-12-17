import { isDefaultValue } from "../../field/default-value/utils/is-default-value"
import type { AnyField } from "../../field/types/field"
import { isFilled } from "../../field/utils/is-filled"

/**
 * Tells whether nobody filled a field in. A field with its `defaultValue` counts as empty, as a new document
 * gets the value without an editor. A switch that is off counts as empty too, as it has no other empty state.
 *
 * @param field - The field.
 * @param value - Its submitted or stored value.
 * @returns Whether the field is left empty.
 */
export const isFieldLeftEmpty = (field: AnyField, value: unknown): boolean => {
  const isSwitchedOff = field.kind === "boolean" && value === false

  return (
    isSwitchedOff || !isFilled(field, value) || isDefaultValue(field, value)
  )
}
