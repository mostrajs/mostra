/**
 * Tells whether a value is an object of values, such as a block, and not a list, a date or a file.
 *
 * @param value - The value.
 * @returns Whether it is made by `{}` or has no prototype.
 */
export const isPlainObject = (
  value: unknown
): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) {
    return false
  }

  const prototype = Object.getPrototypeOf(value)

  return prototype === Object.prototype || prototype === null
}
