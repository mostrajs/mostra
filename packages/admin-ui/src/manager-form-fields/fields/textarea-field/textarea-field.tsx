import { Textarea } from "@medusajs/ui"
import type { ManagerFormInputProps } from "../../types/input-props"

type TextareaFieldProps = ManagerFormInputProps

/**
 * The input of a `textarea` field, bound to the form's value.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const TextareaField = ({
  config,
  field,
  ...controlAttributes
}: TextareaFieldProps) => (
  <Textarea
    {...controlAttributes}
    ref={field.ref}
    name={field.name}
    value={(field.value as string | null) ?? ""}
    onChange={field.onChange}
    onBlur={field.onBlur}
    placeholder={config.placeholder}
    disabled={config.disabled}
  />
)
