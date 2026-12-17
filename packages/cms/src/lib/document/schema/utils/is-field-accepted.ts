import type { FieldRules, Zod } from "../../types/document-schema"
import type { AnyField } from "../../../field/types/field"
import { isRefusedByColumn } from "../../../field/required/utils/is-refused-by-column"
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
 * @param rules - How the fields are checked.
 * @returns Whether the field is accepted.
 */
export const isFieldAccepted = (
  z: Zod,
  field: AnyField,
  fields: AnyField[],
  document: Record<string, unknown>,
  rules: FieldRules
): boolean => {
  const { name } = field
  const value = document[name]
  const isLeftOut = rules.partial && !(name in document)

  if (isLeftOut || findFieldMessage(z, field, value, rules) === undefined) {
    return true
  }

  return (
    isInEmptyScope(rules.scopes ?? [], fields, name, document) &&
    !isRefusedByColumn(field, value)
  )
}
