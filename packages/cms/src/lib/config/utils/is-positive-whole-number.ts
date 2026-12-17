/**
 * Tells whether a value of the config is a whole number from 1 up.
 *
 * @param value - The value.
 * @param max - The largest number it may be, any when left out.
 * @returns Whether it is one.
 */
export const isPositiveWholeNumber = (
  value: unknown,
  max = Number.POSITIVE_INFINITY
): boolean =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= max
