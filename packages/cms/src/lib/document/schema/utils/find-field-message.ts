import type { Zod, FieldRules } from "../../types/document-schema"
import type { AnyField } from "../../../field/types/field"
import { listModeSchemas } from "./list-mode-schemas"
import { isFilled } from "../../../field/utils/is-filled"
import { findDefaultValue } from "../../../field/default-value/utils/find-default-value"
import { isRefusedByColumn } from "../../../field/required/utils/is-refused-by-column"
import { REQUIRED_MESSAGE } from "../../constants/document-schema"
import { findSchemaMessage } from "./find-schema-message"
import { buildValueSchema } from "../../../field/schema/build-value-schema"
import { normalizeRuleValue } from "./normalize-rule-value"

/**
 * Finds what a field's value breaks beyond its type, the one check of a field the shape cannot make. An empty
 * value - missing, `null`, `""` or `[]` - reaches the field's schemas as `null`. An issue the schema gives no
 * message has `Required`. Without schemas, as in the Admin, the field's word decides, `publish` at a publish
 * only. An empty value that is sent is refused too when the column is not nullable, whatever the schemas say.
 * A slug the server fills from its source, and a field left out that has a default, are not required before
 * they are filled. A filled value of the field's type reaches its schemas with their own messages, a date as
 * its ISO text. A value of another type is left to the shape's error. A publish runs the schema of a publish
 * after the one of every save.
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
  { mode, beforeFill, schemas }: FieldRules
): string | undefined => {
  const checked = listModeSchemas(mode, schemas?.fields[field.name])

  if (!isFilled(field, value)) {
    const isLeftToFill =
      field.from !== undefined ||
      (value === undefined && findDefaultValue(field) !== undefined)

    if (beforeFill && isLeftToFill) {
      return undefined
    }

    const isRefused = isRefusedByColumn(field, value)

    if (!schemas) {
      const required =
        isRefused ||
        field.required === "always" ||
        (mode === "publish" && field.required === "publish")

      return required ? REQUIRED_MESSAGE : undefined
    }

    return (
      findSchemaMessage(checked, null, { error: () => REQUIRED_MESSAGE }) ??
      (isRefused ? REQUIRED_MESSAGE : undefined)
    )
  }

  if (!buildValueSchema(z, field).safeParse(value).success) {
    return undefined
  }

  return findSchemaMessage(checked, normalizeRuleValue(value))
}
