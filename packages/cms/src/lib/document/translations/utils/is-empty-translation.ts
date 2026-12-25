/**
 * Tells whether a translated value holds nothing, so the store answers the base value in its place.
 *
 * @param value - The value.
 * @returns Whether it is `null`, left out or an empty text.
 */
export const isEmptyTranslation = (value: unknown): boolean =>
  value == null || value === ""
