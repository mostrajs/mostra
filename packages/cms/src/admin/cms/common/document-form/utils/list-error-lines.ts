import type { ClientCollection } from "../../../../../lib/collection/types/collection"
import type { DocumentError } from "../../../../../lib/document/types/document-errors"
import { describeErrorPlace } from "./describe-error-place"
import { isErrorInForm } from "./is-error-in-form"

/**
 * Lists the errors no field of the form shows, as lines for a toast. Each line names the error's place by its
 * labels, as `describeErrorPlace` does, or by its path when it has none.
 *
 * @param errors - The server's errors.
 * @param fields - The names of the fields and areas the form shows.
 * @param collection - The whole collection, which names the place of an error outside the form.
 * @returns The lines.
 */
export const listErrorLines = (
  errors: DocumentError[],
  fields: string[],
  collection: ClientCollection
): string[] =>
  errors
    .filter((error) => !isErrorInForm(error, fields))
    .map(({ path, message }) => {
      const place = describeErrorPlace(collection, path) ?? path

      return place ? `${place}: ${message}` : message
    })
