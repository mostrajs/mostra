import type { ReactNode, RefCallback } from "react"
import { FieldRequired } from "../../../../shared/field/constants/field-required"
/** What a component reads of a field it edits. */
export type ComponentFieldConfig = {
  label: string
  /** When the field must be filled: at every save, or at a publish; left out for an optional field. */
  required?: FieldRequired
  options?: { value: string; label: string }[]
  multiple?: boolean
  max?: number
}

/** What a component gets: the values and configs of the fields it edits, each under its key, nothing else of the form. */
export type CustomFieldProps<TKey extends string = string> = {
  /** Each field's stored value, by its key. */
  values: Record<TKey, unknown>
  onChange: (key: TKey, value: unknown) => void
  onBlur: (key: TKey) => void
  /** Each field's config. */
  fieldConfigs: Record<TKey, ComponentFieldConfig>
  /** Each field's error message. */
  errors: Record<TKey, string | undefined>
  /** Spread on each field's main input, so that the label, the hint and the error point at it. */
  inputProps: Record<
    TKey,
    {
      id?: string
      /** The field's name in the form. */
      name: string
      "aria-describedby"?: string
      "aria-invalid"?: boolean
      ref: RefCallback<HTMLElement>
    }
  >
  disabled: boolean
}

/** A component that edits a `custom` field, or the fields of a layout node, as the toolkit hands them. */
export type CustomFieldComponent<TKey extends string = string> = (
  props: CustomFieldProps<TKey>
) => ReactNode

/** Imports a `custom` field's component: a module with the component as its default export. */
export type CustomFieldLoader = () => Promise<{
  // A component typed for its own keys fits no narrower type, as its props are read where it is called.
  default: CustomFieldComponent<any>
}>
