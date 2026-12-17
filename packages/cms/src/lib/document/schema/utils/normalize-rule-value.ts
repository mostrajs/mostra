/**
 * Brings a submitted value to the form a schema gets: a date as its ISO text, anything else as it is.
 *
 * @param value - The value.
 * @returns The value a schema gets.
 */
export const normalizeRuleValue = (value: unknown): unknown =>
  value instanceof Date ? value.toISOString() : value
