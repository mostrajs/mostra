import type { Zod, FieldCheckOptions } from "../../types/document-schema"
import {
  type AnyField,
  isFilled,
  buildValueSchema,
} from "../../../../field/admin-shared"
import { listModeSchemas } from "./list-mode-schemas"
import { findEmptyValueMessage } from "./find-empty-value-message"
import { findSchemaMessage } from "./find-schema-message"
import { normalizeRuleValue } from "./normalize-rule-value"

/**
 * Finds what a field's value breaks beyond its type, the one check of a field the shape cannot make. An empty
 * value (missing, `null`, `""` or `[]`) is checked by `findEmptyValueMessage`. A filled value of the field's
 * type reaches its schemas with their own messages, a date as its ISO text. A value of another type is left
 * to the shape's error. A publish runs the schema of a publish after the one of every save.
 *
 * @param z - The Zod instance of the caller.
 * @param field - The field.
 * @param value - Its submitted value.
 * @param checkOptions - How the fields are checked.
 * @returns The message, or `undefined` when the value fits.
 */
export const findFieldMessage = (
  z: Zod,
  field: AnyField,
  value: unknown,
  checkOptions: FieldCheckOptions
): string | undefined => {
  if (!isFilled(field, value)) {
    return findEmptyValueMessage(field, value, checkOptions)
  }

  if (!buildValueSchema(z, field).safeParse(value).success) {
    return undefined
  }

  const { mode, schemas } = checkOptions
  const fieldSchemas = listModeSchemas(mode, schemas?.fields[field.name])

  return findSchemaMessage(fieldSchemas, normalizeRuleValue(value))
}
