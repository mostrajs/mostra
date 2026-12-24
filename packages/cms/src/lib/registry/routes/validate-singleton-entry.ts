import { type RouteEntryConfig, buildConfigError } from "../../config"
import { LIST_ENTRY_KEYS } from "../constants/list-entry-keys"

/**
 * Checks a singleton's entry: it gives no list's key, as a singleton's sections keep their own columns
 * and headings and it has no table.
 *
 * @param entry - The entry, as the config gave it.
 * @param where - The entry's place, for error messages.
 * @throws When it gives a list's key.
 */
export const validateSingletonEntry = (
  entry: RouteEntryConfig,
  where: string
): void => {
  const givenListKeys = LIST_ENTRY_KEYS.filter(
    (name) => (entry as Record<string, unknown>)[name] !== undefined
  )

  if (givenListKeys.length) {
    throw buildConfigError(
      `${where} is a singleton, whose sections keep their own columns and headings and which has no table: leave ${givenListKeys.join(", ")} out`
    )
  }
}
