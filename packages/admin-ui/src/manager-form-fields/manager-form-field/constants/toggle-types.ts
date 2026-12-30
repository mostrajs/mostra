import { ManagerFormFieldType } from "../../../shared/field/constants/manager-form-field-type"
import type { ManagerFormFieldConfig } from "../../types/field-config"

/** The types whose control is beside its label and not under it. */
export const TOGGLE_TYPES: ManagerFormFieldConfig["type"][] = [
  ManagerFormFieldType.CHECKBOX,
  ManagerFormFieldType.SWITCH,
]
