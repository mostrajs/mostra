import { buildConfigError } from "../../config"

/**
 * Checks a route entry's key: text, and no other entry of the page has it, as a table's address names
 * it.
 *
 * @param key - The entry's key, its default filled in.
 * @param seen - The keys of the page's entries before it.
 * @param where - The entry's place, for error messages.
 * @throws When the key is no text, or another entry of the page has it.
 */
export const validateRouteEntryKey = (
  key: string,
  seen: string[],
  where: string
): void => {
  // A JS config can give anything here, which the types do not allow.
  if (typeof key !== "string" || !key.trim()) {
    throw buildConfigError(`${where} needs a "key" of text`)
  }

  if (seen.includes(key)) {
    throw buildConfigError(
      `${where} takes the key "${key}", which another collection of the page has: give one a "key" of its own`
    )
  }
}
