import type { ManagerFormFieldConfig } from "../../../types/field-config"
import type { FieldBinding } from "../../../types/input-props"

/** A combobox bound to the form: one value as a text, several as a list of texts. */
export type ComboboxBinding = {
  /** The values held, as a list for both: what the options are limited by. */
  heldValues: string[]
  /** What the hook gets: a text or `null` for one value, a list for several. */
  hookValue: string | string[] | null
  /**
   * The `Combobox`'s own props for the value. An empty field passes an empty text or list: given
   * `undefined`, the `Combobox` shows the value it remembers itself. A disabled field passes no `onChange`
   * and no clear button: the `Combobox` disables its input alone, and its other buttons still work.
   */
  props: {
    value: string | string[]
    onChange?: (pickedValue?: string | string[]) => void
    displayMode?: "chips"
    allowClear?: boolean
  }
}

/**
 * Builds the binding of a combobox to the form's value. With `multiple` the value is a list of texts, written back as a list.
 * Otherwise it is a text, written back as a text. A cleared field gets an empty text, the value an empty
 * field starts with, so a value picked and cleared again leaves the form unchanged.
 *
 * @param config - The field.
 * @param field - Its binding to the form.
 * @returns The value in each shape a combobox needs it.
 */
export const buildComboboxBinding = (
  config: ManagerFormFieldConfig,
  field: FieldBinding
): ComboboxBinding => {
  const changeValue = config.disabled ? undefined : field.onChange

  if (config.multiple) {
    const heldValues = Array.isArray(field.value)
      ? field.value.filter((held): held is string => typeof held === "string")
      : []

    return {
      heldValues,
      hookValue: heldValues,
      props: {
        value: heldValues,
        onChange:
          changeValue &&
          ((pickedValue) =>
            changeValue(Array.isArray(pickedValue) ? pickedValue : [])),
        displayMode: "chips",
      },
    }
  }

  const heldValue =
    typeof field.value === "string" && field.value ? field.value : null

  return {
    heldValues: heldValue ? [heldValue] : [],
    hookValue: heldValue,
    props: {
      value: heldValue ?? "",
      onChange:
        changeValue &&
        ((pickedValue) =>
          changeValue(typeof pickedValue === "string" ? pickedValue : "")),
      allowClear: !config.disabled && config.clearable !== false,
    },
  }
}
