import type { FieldCheckOptions } from "../../types/document-schema"
import {
  type AnyField,
  findDefaultValue,
  isRefusedByColumn,
} from "../../../../field/admin-shared"
import { REQUIRED_MESSAGE } from "../../constants/document-schema"
import { findSchemaMessage } from "./find-schema-message"
import { listModeSchemas } from "./list-mode-schemas"
import { FieldRequired } from "../../../../../shared/field/constants/field-required"
import { DocumentSchemaMode } from "../../constants/document-schema-mode"

/**
 * Finds why a field cannot stay empty. The field's schemas get `null`, and an issue they give no message has
 * `Required`. Without schemas, as in the Admin, the field's word decides, `publish` at a publish only. An
 * empty value that is sent is refused too when the column is not nullable, whatever the schemas say. A slug
 * the server fills from its source, and a field left out that has a default, are not required before they
 * are filled.
 *
 * @param field - The field.
 * @param value - Its empty value, `undefined` for a field left out.
 * @param checkOptions - How the fields are checked.
 * @returns The message, or `undefined` when the field may stay empty.
 */
export const findEmptyValueMessage = (
  field: AnyField,
  value: unknown,
  { mode, beforeFill, schemas }: FieldCheckOptions
): string | undefined => {
  const hasDefaultToFill =
    value === undefined && findDefaultValue(field) !== undefined
  const isLeftToFill = field.from !== undefined || hasDefaultToFill

  if (beforeFill && isLeftToFill) {
    return undefined
  }

  const isRefused = isRefusedByColumn(field, value)

  if (schemas) {
    const fieldSchemas = listModeSchemas(mode, schemas.fields[field.name])
    const message = findSchemaMessage(fieldSchemas, null, {
      error: () => REQUIRED_MESSAGE,
    })

    return message ?? (isRefused ? REQUIRED_MESSAGE : undefined)
  }

  const isRequiredAtPublish =
    mode === DocumentSchemaMode.PUBLISH &&
    field.required === FieldRequired.PUBLISH
  const isRequired =
    field.required === FieldRequired.ALWAYS || isRequiredAtPublish

  return isRefused || isRequired ? REQUIRED_MESSAGE : undefined
}
