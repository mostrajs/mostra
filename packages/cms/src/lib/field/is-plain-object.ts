/**
 * Checks that a value is a plain object, as a rich text feature or action and their props are.
 *
 * @param value - The value.
 * @returns Whether it is one.
 */
export const isPlainObject = (
  value: unknown
): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
