import { toast } from "@medusajs/ui"
import type { UseFormReturn } from "react-hook-form"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import type { DocumentFormValues } from "../../types/document-form"
import { parseDocumentErrors } from "../../../../../lib/document/admin-shared"
import { applyServerErrors } from "./apply-server-errors"
import { listErrorLines } from "./list-error-lines"

type ReportServerErrorsInput = {
  form: UseFormReturn<DocumentFormValues>
  /** The error's message, one `<path>: <message>` per line. */
  message: string
  /** The names of the fields and areas the form shows. */
  shownNames: string[]
  /** The whole collection, which names the place of an error outside the form. */
  collection: ClientCollection
  /** What failed, as the toast's title. */
  title: string
}

/**
 * Shows why the server refused a save or a publish. Each error is shown on its field, and always in a toast,
 * as the field may be in a closed tab. The toast lists the errors no field of the form shows.
 *
 * @param input - The form, the message, what the form shows, the collection, and the toast's title.
 */
export const reportServerErrors = ({
  form,
  message,
  shownNames,
  collection,
  title,
}: ReportServerErrorsInput): void => {
  const errors = parseDocumentErrors(message)
  const lines = listErrorLines(errors, shownNames, collection)

  applyServerErrors(form, errors, shownNames)

  toast.error(title, {
    description: lines.length ? lines.join("\n") : undefined,
  })
}
