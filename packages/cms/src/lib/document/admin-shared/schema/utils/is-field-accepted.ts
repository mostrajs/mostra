import type { FieldCheckOptions, Zod } from "../../types/document-schema"
import {
  type AnyField,
  isRefusedByColumn,
} from "../../../../field/admin-shared"
import { isInEmptyScope } from "../../validation-scope/is-in-empty-scope"
import { findFieldMessage } from "./find-field-message"

/**
 * Tells whether a field passes its own check. A field a partial body leaves out passes. So does one in an
 * optional validation scope left empty, unless its column cannot store the empty value.
 *
 * @param z - The Zod instance of the caller.
 * @param field - The field.
 * @param fields - The fields of the document or the block.
 * @param document - The submitted values.
 * @param checkOptions - How the fields are checked.
 * @returns Whether the field is accepted.
 */
export const isFieldAccepted = (
  z: Zod,
  field: AnyField,
  fields: AnyField[],
  document: Record<string, unknown>,
  checkOptions: FieldCheckOptions
): boolean => {
  const { name } = field
  const value = document[name]
  const isLeftOut = checkOptions.partial && !(name in document)

  if (
    isLeftOut ||
    findFieldMessage(z, field, value, checkOptions) === undefined
  ) {
    return true
  }

  return (
    isInEmptyScope(checkOptions.scopes ?? [], fields, name, document) &&
    !isRefusedByColumn(field, value)
  )
}
