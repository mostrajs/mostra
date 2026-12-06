import { HTML_ENTITIES } from "./constants/html-entities"
/**
 * Escapes a text for HTML, so it shows as written in an element or in a quoted attribute value: `<b>`
 * stays the text `<b>`. Every character is kept. For any value a storefront writes into HTML: a title,
 * a description, an image's alt text.
 *
 * @param text - The text.
 * @returns The text with `&`, `<`, `>`, `"` and `'` written as entities.
 */
export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character])
