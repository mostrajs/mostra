import { isRecord } from "../../../../shared/object/is-record"
import { FORMAT_FUNCTIONS } from "../../constants/format-functions"

/**
 * Tells whether a value has every function of a rich text format.
 *
 * @param format - The value.
 * @returns Whether it does.
 */
export const hasFormatFunctions = (format: unknown): boolean =>
  isRecord(format) &&
  FORMAT_FUNCTIONS.every((name) => typeof format[name] === "function")
