import type { ManagerFormFieldConfig } from "../../../types/field-config"
/** A field of a component node, described for the toolkit: the key its component reads it under, and its config. */
export type LayoutComponentEntry = {
  key: string
  config: ManagerFormFieldConfig
}
