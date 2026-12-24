import {
  isDefaultValue,
  type AnyField,
  isFilled,
} from "../../../field/admin-shared"
import { FieldType } from "../../../config/admin-shared"

/**
 * Tells whether nobody filled a field in. A field with its `defaultValue` counts as empty, as a new document
 * gets the value without an editor. A switch that is off counts as empty too, as it has no other empty state.
 *
 * @param field - The field.
 * @param value - Its submitted or stored value.
 * @returns Whether the field is left empty.
 */
export const isFieldLeftEmpty = (field: AnyField, value: unknown): boolean => {
  const isSwitchedOff = field.kind === FieldType.BOOLEAN && value === false

  return (
    isSwitchedOff || !isFilled(field, value) || isDefaultValue(field, value)
  )
}
