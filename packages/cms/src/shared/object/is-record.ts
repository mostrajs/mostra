/**
 * Tells whether a value is an object whose keys can be read: any object but a list, so a date or a class too.
 *
 * @param value - The value.
 * @returns Whether it is an object.
 */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
