import type { DocumentError } from "../types/document-errors"

/** One line of an error message: a dot path, a colon, the message. */
const ERROR_LINE = /^([A-Za-z_]\w*(?:\.\w+)*): (.+)$/

/** What a marked general error starts with: the empty path and its colon. */
const GENERAL_ERROR_MARK = ": "

/**
 * Tells whether a general error's message would be read back as something else: as an error of a field, or as
 * a marked message.
 *
 * @param message - The message.
 * @returns Whether it needs the mark.
 */
const isMisreadAlone = (message: string): boolean =>
  ERROR_LINE.test(message) || message.startsWith(GENERAL_ERROR_MARK)

/**
 * Writes one error as a line. The line breaks of its message become spaces, as each line is an error of its
 * own.
 *
 * @param error - The error.
 * @returns `<path>: <message>`, or the message alone for an error without a path. A message that would be
 * misread alone follows an empty path, as `: <message>`.
 */
const formatErrorLine = ({ path, message }: DocumentError): string => {
  const line = message.trim().replace(/\s*\n\s*/g, " ")

  if (path) {
    return `${path}: ${line}`
  }

  return isMisreadAlone(line) ? `${GENERAL_ERROR_MARK}${line}` : line
}

/**
 * Reads one line back into its error.
 *
 * @param line - The line.
 * @returns The error, with an empty path for a line that does not start with a dot path.
 */
const parseErrorLine = (line: string): DocumentError => {
  if (line.startsWith(GENERAL_ERROR_MARK)) {
    return { path: "", message: line.slice(GENERAL_ERROR_MARK.length) }
  }

  const match = ERROR_LINE.exec(line)

  return match
    ? { path: match[1], message: match[2] }
    : { path: "", message: line }
}

/**
 * Writes errors as the message of an `INVALID_DATA` error.
 *
 * @param errors - The errors.
 * @returns One line per error: `<path>: <message>`, or the message alone for an error without a path. A
 * message without a path that starts as a path does, such as `title: and slug must differ`, is written as
 * `: <message>`.
 */
export const formatDocumentErrors = (
  errors: readonly DocumentError[]
): string => errors.map(formatErrorLine).join("\n")

/**
 * Reads errors back from the message of an `INVALID_DATA` or `DUPLICATE_ERROR` error, the reverse of
 * `formatDocumentErrors`, so the Admin can show each one on its field.
 *
 * @param message - The error's message, one error per line.
 * @returns One error per line; a line that does not start with a dot path, such as a database error,
 * is a general error with an empty path.
 */
export const parseDocumentErrors = (message: string): DocumentError[] =>
  message
    .split("\n")
    .filter((line) => line.trim())
    .map(parseErrorLine)
