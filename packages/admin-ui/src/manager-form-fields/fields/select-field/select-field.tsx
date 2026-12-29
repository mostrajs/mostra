import { Select } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../hooks/use-manager-form-fields-translation"
import type { SelectGroupOption, SelectOption } from "../../types/field-config"
import type { ManagerFormInputProps } from "../types/input-props"
import { hasOption } from "./utils/has-option"

type SelectFieldProps = ManagerFormInputProps

/**
 * The value of the **Clear** option, as `Select` takes no option with an empty one. It never reaches the
 * form.
 */
const CLEAR_VALUE = "mostra_clear"

/**
 * Tells whether a select's options come in groups.
 *
 * @param options - The select's options.
 * @returns Whether they are groups of options.
 */
const isGroupedOptions = (
  options: SelectOption[] | SelectGroupOption[]
): options is SelectGroupOption[] =>
  options.length > 0 && "groupName" in options[0]

/**
 * Renders the select options of a field, in groups when its options have them.
 *
 * @param options - The field's options.
 * @returns The select's items.
 */
const renderSelectOptions = (options: SelectOption[] | SelectGroupOption[]) =>
  isGroupedOptions(options)
    ? options.map((group) => (
        <Select.Group key={group.groupName}>
          <Select.Label>{group.groupName}</Select.Label>
          {group.options.map((option) => (
            <Select.Item key={option.value} value={option.value}>
              {option.label}
            </Select.Item>
          ))}
        </Select.Group>
      ))
    : options.map((option) => (
        <Select.Item key={option.value} value={option.value}>
          {option.label}
        </Select.Item>
      ))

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
        {renderSelectOptions(options)}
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
