import type { Zod, ObjectSchema, FieldRules } from "../types/document-schema"
import type { AnyField } from "../../field/types/field"
import { isChecked } from "./utils/is-checked"
import { findFieldMessage } from "./utils/find-field-message"
import { isInEmptyScope } from "../validation-scope/is-in-empty-scope"
import { isRefusedByColumn } from "../../field/required/utils/is-refused-by-column"
import { isRecord } from "../../../shared/object/is-record"

/**
 * Adds to an object's schema the check of each field that a type cannot say, as `findFieldMessage`
 * makes it, so a missing value is reported next to the type errors of the other fields. A field a
 * partial body leaves out is not checked, nor is one outside `checked`. One in an optional validation
 * scope left empty is refused only where its column cannot store it.
 *
 * @param z - The Zod instance of the caller.
 * @param schema - The object's schema, its fields' shape included.
 * @param fields - The editable fields.
 * @param rules - How the fields are checked.
 * @returns The schema with the checks.
 */
export const addFieldRules = (
  z: Zod,
  schema: ObjectSchema,
  fields: AnyField[],
  rules: FieldRules
): ObjectSchema => {
  return fields
    .filter(({ name }) => isChecked(rules.checked, name))
    .reduce(
      (current, field) =>
        current.refine(
          (document: Record<string, unknown>) =>
            (rules.partial && !(field.name in document)) ||
            findFieldMessage(z, field, document[field.name], rules) ===
              undefined ||
            (isInEmptyScope(rules.scopes ?? [], fields, field.name, document) &&
              !isRefusedByColumn(field, document[field.name])),
          {
            path: [field.name],
            error: (issue) =>
              findFieldMessage(
                z,
                field,
                (issue.input as Record<string, unknown>)[field.name],
                rules
              ),
            when: (payload) => isRecord(payload.value),
          }
        ),
      schema
    )
}
