import { Select } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"
import type { ManagerFormInputProps } from "../../types/input-props"
import { SelectOptions } from "./select-options"
import { hasOption } from "./utils/has-option"

type SelectFieldProps = ManagerFormInputProps

/**
 * The value of the **Clear** option, as `Select` takes no option with an empty one. It never reaches the
 * form.
 */
const CLEAR_VALUE = "mostra_clear"

/**
 * The input of a `select` field, bound to the form's value. Without a placeholder of its own it shows
 * the dashboard's "Select". While an option is picked, the list ends with **Clear**, unless `clearable` is
 * `false`. A held value that the options lack shows as an unknown value, the first in the list.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const SelectField = ({
  config,
  field,
  ...controlAttributes
}: SelectFieldProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const selectedValue = (field.value as string | null) ?? ""
  const options = config.options ?? []
  const isUnknownValue =
    Boolean(selectedValue) && !hasOption(options, selectedValue)

  return (
    <Select
      value={selectedValue}
      onValueChange={(pickedValue) =>
        field.onChange(pickedValue === CLEAR_VALUE ? "" : pickedValue)
      }
      disabled={config.disabled}
    >
      <Select.Trigger
        {...controlAttributes}
        ref={field.ref}
        onBlur={field.onBlur}
      >
        <Select.Value placeholder={config.placeholder ?? t("general.select")} />
      </Select.Trigger>
      <Select.Content className="z-50">
        {isUnknownValue && (
          <Select.Item value={selectedValue}>
            {t("combobox.unknownValue", { value: selectedValue })}
          </Select.Item>
        )}
        <SelectOptions options={options} />
        {config.clearable !== false && selectedValue && (
          <>
            <Select.Separator />
            <Select.Item value={CLEAR_VALUE}>{t("actions.clear")}</Select.Item>
          </>
        )}
      </Select.Content>
    </Select>
  )
}
