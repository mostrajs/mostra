import type { ComponentType } from "react"
import { ManagerFormFieldType } from "../../shared/field/constants/manager-form-field-type"
import {
  CheckboxField,
  ChipInputField,
  ComboboxField,
  CustomField,
  DateField,
  MediaField,
  NumberField,
  SelectField,
  SwitchField,
  TextareaField,
  TextField,
  UrlField,
} from "../fields"
import type { ManagerFormInputProps } from "../types/input-props"

/** The input of each built-in field type, one file each in `fields/`. */
export const FIELD_INPUTS: Record<
  ManagerFormFieldType,
  ComponentType<ManagerFormInputProps>
> = {
  [ManagerFormFieldType.TEXT]: TextField,
  [ManagerFormFieldType.TEXTAREA]: TextareaField,
  [ManagerFormFieldType.URL]: UrlField,
  [ManagerFormFieldType.NUMBER]: NumberField,
  [ManagerFormFieldType.SELECT]: SelectField,
  [ManagerFormFieldType.COMBOBOX]: ComboboxField,
  [ManagerFormFieldType.CUSTOM]: CustomField,
  [ManagerFormFieldType.CHIP_INPUT]: ChipInputField,
  [ManagerFormFieldType.DATE]: DateField,
  [ManagerFormFieldType.MEDIA]: MediaField,
  [ManagerFormFieldType.CHECKBOX]: CheckboxField,
  [ManagerFormFieldType.SWITCH]: SwitchField,
}
