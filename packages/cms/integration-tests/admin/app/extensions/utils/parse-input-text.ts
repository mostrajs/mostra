/**
 * Reads a field's value from the text of its input.
 *
 * @param text - The text.
 * @param currentValue - The value the field has, which says whether it is a list.
 * @returns The text, or the items between its commas for a list.
 */
export const parseInputText = (
  text: string,
  currentValue: unknown
): string | string[] => (Array.isArray(currentValue) ? text.split(",") : text)
