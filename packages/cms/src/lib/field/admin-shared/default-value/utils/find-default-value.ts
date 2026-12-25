import type { AnyField } from "../../types/field"
import { FieldType } from "../../../../config/admin-shared"

/**
 * Finds the value a new document or a new block gets for a field it leaves out. It is the config's
 * `defaultValue`, or `false` for a switch, which has no other empty value.
 *
 * @param field - The field.
 * @returns The value, or `undefined` when the field starts empty.
 */
export const findDefaultValue = (field: AnyField): AnyField["defaultValue"] =>
  field.defaultValue ?? (field.kind === FieldType.BOOLEAN ? false : undefined)
