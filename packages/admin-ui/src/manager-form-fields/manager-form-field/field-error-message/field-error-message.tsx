import { Form } from "@medusajs/dashboard/components"
import { Hint } from "@medusajs/ui"
import { get, useFormState } from "react-hook-form"
import { findFieldErrorMessage } from "../../utils/find-field-error-message"
import { findOwnErrorMessage } from "../../utils/find-own-error-message"

type FieldErrorMessageProps = {
  /** The field's form path. */
  name: string
}

/**
 * Shows a field's error under its input. The dashboard's `Form.ErrorMessage` shows the field's own error
 * only, so the error of an item of a list is drawn here in the same style.
 *
 * @param props - The field's form path.
 */
export const FieldErrorMessage = ({ name }: FieldErrorMessageProps) => {
  const { errors } = useFormState({ name })
  const error = get(errors, name)

  if (findOwnErrorMessage(error)) {
    return <Form.ErrorMessage />
  }

  const message = findFieldErrorMessage(error)

  return message ? <Hint variant="error">{message}</Hint> : null
}
