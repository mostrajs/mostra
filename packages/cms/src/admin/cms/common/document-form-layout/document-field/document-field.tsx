import { memo } from "react"
import type { Field } from "../../../../../lib/field/admin-shared"
import { ManagerFormField } from "../../../../components/manager-form-fields"
import { useScopedFields } from "../../hooks/use-scoped-fields"
import { buildFieldConfig } from "../../field/utils/build-field-config"
import { useDocumentForm } from "../../document-form-provider"
import { CheckedDocumentField } from "./checked-document-field"
import { FieldType } from "../../../../../lib/config/admin-shared"

export type DocumentFieldProps = {
  field: Field
}

/**
 * Renders one field of a document. A slug or a unique field goes through `CheckedDocumentField`, which fills,
 * checks and locks it. Any other field goes straight to `ManagerFormField`. Its label says whether the field
 * is required now, which depends on its validation scope. Memoized, so a render of the form leaves the field
 * alone. Each field follows its own value and error through `Form.Field`, and what the form shares comes from
 * `DocumentFormProvider`.
 *
 * @param props - The field.
 */
export const DocumentField = memo((props: DocumentFieldProps) => {
  const { form, collection } = useDocumentForm()
  const [field] = useScopedFields([props.field])

  return field.kind === FieldType.SLUG ||
    collection.uniqueColumns.includes(field.name) ? (
    <CheckedDocumentField field={field} />
  ) : (
    <ManagerFormField
      form={form}
      basePath="document"
      config={buildFieldConfig(field)}
    />
  )
})
