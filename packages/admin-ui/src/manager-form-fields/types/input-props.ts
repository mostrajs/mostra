import type { ComponentType } from "react"
import type { ControllerRenderProps } from "react-hook-form"
import type { ManagerFormFieldConfig } from "./field-config"

/** What an input needs of the form's field: its value, its handlers and its ref. */
export type FieldBinding = Pick<
  ControllerRenderProps,
  "name" | "onChange" | "onBlur" | "ref"
> & {
  value: unknown
}

/** What `Form.Control` hands its input, so the label, the hint and the error point at it. */
export type FormControlAttributes = {
  id?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
}

/** What a field's input gets: the field, its binding to the form, and what `Form.Control` hands it. */
export type ManagerFormInputProps = FormControlAttributes & {
  config: ManagerFormFieldConfig
  field: FieldBinding
}

/** Inputs by the field type each one draws. */
export type FieldInputs = Record<string, ComponentType<ManagerFormInputProps>>
