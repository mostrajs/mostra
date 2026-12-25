import { Button, Text } from "@medusajs/ui"
import { useState } from "react"
import { useAdminTranslation } from "../../../../hooks/use-admin-translation"
import {
  ManagerFormField,
  useFormLock,
} from "../../../../components/manager-form-fields"
import { useSlugFill } from "../../hooks/use-slug-fill"
import { useTakenValueCheck } from "../../hooks/use-taken-value-check"
import { buildFieldConfig } from "../../field/utils/build-field-config"
import { useDocumentForm } from "../../document-form-provider"
import { FieldType } from "../../../../../lib/config/admin-shared"
import type { Field } from "../../../../../lib/field/admin-shared"

export type CheckedDocumentFieldProps = {
  field: Field
}

/**
 * Renders a slug or a unique field of a document through `ManagerFormField`, with what belongs to it
 * under it: a slug filled from its source, a unique value checked against the live documents with a free
 * one offered, and on the document page the slug lock.
 *
 * A locked slug is disabled, with a note on what a change does and **Unlock**, which makes it editable
 * until the page is left. Both buttons wait while the form is locked.
 *
 * @param props - The field.
 */
export const CheckedDocumentField = ({ field }: CheckedDocumentFieldProps) => {
  const { form, collection, documentId, autoFilledRef, onTakenChange } =
    useDocumentForm()
  const { t } = useAdminTranslation()
  const isFormLocked = useFormLock()
  const [unlocked, setUnlocked] = useState(false)
  const isSlugLocked =
    documentId !== undefined &&
    field.kind === FieldType.SLUG &&
    field.lockOnEdit === true &&
    !unlocked

  useSlugFill({ form, field, autoFilledRef })
  const { offer, acceptOffer } = useTakenValueCheck({
    form,
    collection,
    field,
    documentId,
    autoFilledRef,
    onTakenChange,
  })

  return (
    <div className="flex flex-col gap-y-2">
      <ManagerFormField
        form={form}
        basePath="document"
        config={{ ...buildFieldConfig(field), disabled: isSlugLocked }}
      />
      {isSlugLocked && (
        <div className="flex items-center justify-between gap-x-4">
          <Text size="small" leading="compact" className="text-ui-fg-subtle">
            {t("documents.form.slugLocked", { label: field.label })}
          </Text>
          <Button
            size="small"
            variant="secondary"
            type="button"
            disabled={isFormLocked}
            onClick={() => setUnlocked(true)}
          >
            {t("documents.form.unlock")}
          </Button>
        </div>
      )}
      {offer && (
        <div>
          <Button
            size="small"
            variant="secondary"
            type="button"
            disabled={isFormLocked}
            onClick={acceptOffer}
          >
            {t("documents.form.useSuggestion", { value: offer })}
          </Button>
        </div>
      )}
    </div>
  )
}
