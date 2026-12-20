import type { ClientText } from "./admin-shared/types/text"
/**
 * Describes a prepared text as an error of the config quotes it: the text, or the translation's key.
 *
 * @param text - The text.
 * @returns What the error quotes.
 */
export const describeText = (text: ClientText): string =>
  typeof text === "string" ? text : text.key
