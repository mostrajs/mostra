import type { UseFormReturn } from "react-hook-form"
import type { DocumentError } from "../../../../../lib/document/types/document-errors"
import type { DocumentFormValues } from "../../types/document-form"
import { isErrorInForm } from "./is-error-in-form"

/**
 * Shows on the form's fields the errors of a save the server refused. An error at a field the form does not
 * show is left out.
 *
 * @param form - The document form.
 * @param errors - The server's errors.
 * @param fields - The names of the fields and areas the form shows.
 */
export const applyServerErrors = (
  form: UseFormReturn<DocumentFormValues>,
  errors: DocumentError[],
  fields: string[]
): void => {
  for (const error of errors) {
    if (isErrorInForm(error, fields)) {
      form.setError(`document.${error.path}`, {
        type: "server",
        message: error.message,
      })
    }
  }
}
