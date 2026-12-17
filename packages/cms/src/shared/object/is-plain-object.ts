import { isRecord } from "./is-record"

/**
 * Tells whether a value is a plain object: made by `{}` or with no prototype, not a date, a list or a class.
 *
 * @param value - The value.
 * @returns Whether it is a plain object.
 */
export const isPlainObject = (
  value: unknown
): value is Record<string, unknown> => {
  if (!isRecord(value)) {
    return false
  }

  const prototype = Object.getPrototypeOf(value)

  return prototype === Object.prototype || prototype === null
}
