import { isSameValue } from "../../utils/is-same-value"
import type { AnyField } from "../../types/field"
import { FieldType } from "../../../../config/admin-shared"

/**
 * Tells whether a field has the config's `defaultValue`, which a new document gets without an editor. A
 * date is compared by its time, as the config has a text, and a stored or a submitted one may be a `Date`.
 *
 * @param field - The field.
 * @param value - Its submitted or stored value.
 * @returns Whether the field has a `defaultValue` and the value is the same.
 */
export const isDefaultValue = (field: AnyField, value: unknown): boolean => {
  const { kind, defaultValue } = field

  if (defaultValue === undefined) {
    return false
  }

  return kind === FieldType.DATE
    ? isSameValue(
        new Date(value as string | Date),
        new Date(defaultValue as string)
      )
    : isSameValue(value, defaultValue)
}
