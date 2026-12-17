import type { Zod, FieldRules } from "../../types/document-schema"
import type { AnyField } from "../../../field/types/field"
import { listModeSchemas } from "./list-mode-schemas"
import { isFilled } from "../../../field/utils/is-filled"
import { findEmptyValueMessage } from "./find-empty-value-message"
import { findSchemaMessage } from "./find-schema-message"
import { buildValueSchema } from "../../../field/schema/build-value-schema"
import { normalizeRuleValue } from "./normalize-rule-value"

/**
 * Finds what a field's value breaks beyond its type, the one check of a field the shape cannot make. An empty
 * value - missing, `null`, `""` or `[]` - is checked by `findEmptyValueMessage`. A filled value of the
 * field's type reaches its schemas with their own messages, a date as its ISO text. A value of another type
 * is left to the shape's error. A publish runs the schema of a publish after the one of every save.
 *
 * @param z - The Zod instance of the caller.
 * @param field - The field.
 * @param value - Its submitted value.
 * @param rules - How the fields are checked.
 * @returns The message, or `undefined` when the value fits.
 */
export const findFieldMessage = (
  z: Zod,
  field: AnyField,
  value: unknown,
  rules: FieldRules
): string | undefined => {
  if (!isFilled(field, value)) {
    return findEmptyValueMessage(field, value, rules)
  }

  if (!buildValueSchema(z, field).safeParse(value).success) {
    return undefined
  }

  const { mode, schemas } = rules
  const fieldSchemas = listModeSchemas(mode, schemas?.fields[field.name])

  return findSchemaMessage(fieldSchemas, normalizeRuleValue(value))
}
