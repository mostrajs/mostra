/**
 * Tells whether a value is a text with something in it, as a sent slug or unique value is.
 *
 * @param value - The value sent or stored.
 * @returns Whether it is a string that is not empty.
 */
export const isFilledText = (value: unknown): value is string =>
  typeof value === "string" && value !== ""
