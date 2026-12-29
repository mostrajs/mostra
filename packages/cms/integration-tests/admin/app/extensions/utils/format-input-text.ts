/**
 * Writes a field's value as the text of its input.
 *
 * @param value - The value, a text or a list of texts.
 * @returns The text, a list's items joined with commas.
 */
export const formatInputText = (value: unknown): string =>
  Array.isArray(value) ? value.join(",") : String(value ?? "")
