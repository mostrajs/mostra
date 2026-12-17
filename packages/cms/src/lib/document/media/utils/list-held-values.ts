/**
 * Lists the values of a media field: an array's texts, or the one text. Anything else, such as an empty text
 * or `null`, is no value. The schema refuses what is not a text.
 *
 * @param value - The field's value.
 * @returns The values.
 */
export const listHeldValues = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).filter(
    (held): held is string => typeof held === "string" && held !== ""
  )
