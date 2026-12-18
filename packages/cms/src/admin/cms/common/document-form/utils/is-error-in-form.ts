import type { DocumentError } from "../../../../../lib/document/types/document-errors"

/**
 * Tells whether a form shows the field an error is at.
 *
 * @param error - The error.
 * @param fields - The names of the fields and areas the form shows. A block's path, such as
 * `sections.2.heading`, is in the area it starts with.
 * @returns Whether the form shows it.
 */
export const isErrorInForm = (
  { path }: DocumentError,
  fields: string[]
): boolean => fields.includes(path.split(".")[0])
