import { buildComboboxOptions } from "./build-combobox-options"
import type { FieldBinding, FormControlAttributes } from "../types/input-props"
import type { ManagerFormFieldConfig } from "../types/field-config"
import type {
  ComponentFieldConfig,
  CustomFieldProps,
} from "../types/custom-field"

/** A field a component edits, bound to the form: its key, its config, its binding, its error and its input's attributes. */
export type ComponentFieldBinding = {
  key: string
  config: ManagerFormFieldConfig
  field: FieldBinding
  error?: string
  /** What ties the field's input to its label, hint and error. */
  controlAttributes: FormControlAttributes
}

/**
 * Describes a field for the component that edits it: its label, when it must be filled, its listed
 * options, and how many values it holds.
 *
 * @param config - The field's config.
 * @returns What the component reads of the field.
 */
const describeComponentField = (
  config: ManagerFormFieldConfig
): ComponentFieldConfig => ({
  label: config.label,
  required: config.required,
  options: config.options && buildComboboxOptions(config.options),
  multiple: config.multiple,
  max: config.maxItems,
})

/**
 * Builds a component's props from the fields it edits, each under its key: one field drawn inside its
 * label and error, or the several fields of a layout node.
 *
 * @param bindings - The fields, bound to the form.
 * @param isLocked - Whether the form is locked, which disables the component whatever its fields say.
 * @returns The props.
 */
export const buildComponentProps = (
  bindings: ComponentFieldBinding[],
  isLocked = false
): CustomFieldProps => ({
  values: Object.fromEntries(
    bindings.map(({ key, field }) => [key, field.value])
  ),
  onChange: (key, value) =>
    bindings.find((binding) => binding.key === key)?.field.onChange(value),
  onBlur: (key) =>
    bindings.find((binding) => binding.key === key)?.field.onBlur(),
  fieldConfigs: Object.fromEntries(
    bindings.map(({ key, config }) => [key, describeComponentField(config)])
  ),
  errors: Object.fromEntries(bindings.map(({ key, error }) => [key, error])),
  inputProps: Object.fromEntries(
    bindings.map(({ key, field, controlAttributes }) => [
      key,
      { ...controlAttributes, name: field.name, ref: field.ref },
    ])
  ),
  disabled: isLocked || bindings.some(({ config }) => Boolean(config.disabled)),
})
