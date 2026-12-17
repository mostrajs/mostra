import type { UseFormReturn } from "react-hook-form"
import type { ClientCollection } from "../../../../lib/collection/types/collection"
import { parseDocumentErrors } from "../../../../lib/document/schema/document-errors"
import type { DocumentFormValues } from "../types/document-form"
import { describeErrorPlace } from "./describe-error-place"

/**
 * Shows the errors of a save the server refused on the form's fields. It writes the others as lines that name
 * their place by its labels, as `describeErrorPlace` does.
 *
 * @param form - The document form.
 * @param message - The error's message, one `<path>: <message>` per line.
 * @param fields - The names of the fields and areas the form shows; a block's path, as
 * `sections.2.heading`, lands under its area's name.
 * @param collection - The whole collection, which names the place of an error outside the form.
 * @returns The lines no field of the form shows, for a toast.
 */
export const setServerErrors = (
  form: UseFormReturn<DocumentFormValues>,
  message: string,
  fields: string[],
  collection: ClientCollection
): string[] =>
  parseDocumentErrors(message).flatMap((error) => {
    if (!fields.includes(error.path.split(".")[0])) {
      const place = describeErrorPlace(collection, error.path) ?? error.path

      return [place ? `${place}: ${error.message}` : error.message]
    }

    form.setError(`document.${error.path}`, {
      type: "server",
      message: error.message,
    })

    return []
  })
