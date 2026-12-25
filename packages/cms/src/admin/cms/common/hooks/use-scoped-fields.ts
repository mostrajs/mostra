import { useWatch } from "react-hook-form"
import { findOptionalScope } from "../../../../lib/document/admin-shared"
import type { Field } from "../../../../lib/field/admin-shared"
import { useDocumentForm } from "../document-form-provider"
import { describeScope } from "../layout/utils/describe-scope"
import { FieldRequired } from "../../../../shared/field/constants/field-required"

/**
 * Gives a document's fields with `required` as it is now, which their labels show. A field every save
 * requires is not required while its optional validation scope is empty, such as a tab with
 * `validationScope`. The component renders again only when that changes.
 *
 * @param fields - The fields.
 * @returns The fields in their order, each as it was unless its `required` differs now.
 */
export const useScopedFields = (fields: Field[]): Field[] => {
  const { form, collection, optionalScopes } = useDocumentForm()
  const scopes = fields.map(({ name, required }) =>
    required === FieldRequired.ALWAYS
      ? findOptionalScope(optionalScopes, [name])
      : undefined
  )
  const isScoped = scopes.some(Boolean)
  const requiredByField = useWatch({
    control: form.control,
    name: "document",
    disabled: !isScoped,
    compute: (formValues) =>
      scopes.map((scope, index) =>
        scope
          ? describeScope(collection, scope, formValues).required
          : fields[index].required
      ),
  })

  if (!isScoped) {
    return fields
  }

  return fields.map((field, index) =>
    field.required === requiredByField[index]
      ? field
      : { ...field, required: requiredByField[index] }
  )
}
