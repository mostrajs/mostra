/**
 * Turns an emptied input into `null`, which clears its column whatever its kind.
 *
 * @param value - The input's value.
 * @returns `null` for an empty text or an empty list, the value otherwise.
 */
export const normalizeEmptyValue = (value: unknown): unknown =>
  value === "" || (Array.isArray(value) && value.length === 0) ? null : value
