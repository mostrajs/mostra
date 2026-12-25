import {
  CONTROL_CHARACTERS_PATTERN,
  CONTROL_CHARACTERS_BUT_LINE_BREAKS_PATTERN,
} from "./constants/control-characters"
/**
 * Tells whether a text holds a control character: `U+0000` to `U+001F` or `U+007F`. PostgreSQL refuses
 * `U+0000` in a text column, and the rest have no place in content.
 *
 * @param text - The text.
 * @param options - `multiline` allows tab, line feed and carriage return, which a text of several lines
 * holds.
 * @returns Whether the text holds one.
 */
export const hasControlCharacters = (
  text: string,
  { multiline }: { multiline: boolean }
): boolean =>
  (multiline
    ? CONTROL_CHARACTERS_BUT_LINE_BREAKS_PATTERN
    : CONTROL_CHARACTERS_PATTERN
  ).test(text)
