import { isFilled } from "../../utils/is-filled"
import type { AnyField } from "../../types/field"

/**
 * Tells whether a field is sent empty although its column is not nullable, so the database would refuse
 * the `null` it is stored as. A field that is left out is not sent.
 *
 * @param field - The field.
 * @param value - Its submitted value, `undefined` for a field left out.
 * @returns Whether the value is sent, empty, and cannot be stored.
 */
export const isRefusedByColumn = (field: AnyField, value: unknown): boolean =>
  value !== undefined && !field.nullable && !isFilled(field, value)
