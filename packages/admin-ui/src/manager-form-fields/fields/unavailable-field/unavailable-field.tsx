import { Text } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"
import type { ManagerFormInputProps } from "../../types/input-props"

type UnavailableFieldProps = ManagerFormInputProps

/**
 * Stands in for the input of a field whose type has none, and says so. It writes nothing, so the form keeps
 * the field's value and a save sends it unchanged.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const UnavailableField = ({
  config,
  field: _field,
  ...controlAttributes
}: UnavailableFieldProps) => {
  const { t } = useManagerFormFieldsTranslation()

  return (
    <div
      {...controlAttributes}
      className="bg-ui-bg-field shadow-borders-base flex items-start rounded-md px-3 py-2"
    >
      <Text size="small" leading="compact" className="text-ui-fg-muted">
        {t("field.unavailable", { type: config.type })}
      </Text>
    </div>
  )
}
