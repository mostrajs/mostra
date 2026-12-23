import type { AnyField } from "../admin-shared/types/field"
import { FieldRequired } from "../../../shared/field/constants/field-required"

/**
 * Readies the fields of a document without drafts, its blocks' included. Every save of it is live, so a field
 * a publish needs is needed at every save. The Admin, which has no schemas, reads it from `required`.
 *
 * @param fields - The fields, as their schemas describe them.
 * @returns The fields, each one required at a publish now required always.
 */
export const prepareLiveFields = <Field extends AnyField>(
  fields: Field[]
): Field[] =>
  fields.map((field) =>
    field.required === FieldRequired.PUBLISH
      ? { ...field, required: FieldRequired.ALWAYS }
      : field
  )
