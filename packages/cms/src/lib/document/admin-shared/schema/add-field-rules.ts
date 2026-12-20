import type { Zod, ObjectSchema, FieldRules } from "../types/document-schema"
import type { AnyField } from "../../../field/admin-shared"
import { isChecked } from "./utils/is-checked"
import { findFieldMessage } from "./utils/find-field-message"
import { isFieldAccepted } from "./utils/is-field-accepted"
import { isRecord } from "../../../../shared/object/is-record"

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
            isFieldAccepted(z, field, fields, document, rules),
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
