import type { RouteEntryConfig } from "../../config/types/route"
import type { RegistryRouteEntry } from "../types/route"
import { LIST_KEYS } from "../constants/route-entry-keys"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Resolves a singleton's entry: its key alone, as its sections keep their own columns and headings and
 * it has no table.
 *
 * @param entry - The entry, as the config gave it.
 * @param key - The entry's key, its default filled in.
 * @param where - The entry's place, for error messages.
 * @returns The entry.
 * @throws When it gives a list's key.
 */
export const prepareSingletonEntry = (
  entry: RouteEntryConfig,
  key: string,
  where: string
): RegistryRouteEntry => {
  const given = LIST_KEYS.filter(
    (name) => (entry as Record<string, unknown>)[name] !== undefined
  )

  if (given.length) {
    throw buildConfigError(
      `${where} is a singleton, whose sections keep their own columns and headings and which has no table: leave ${given.join(", ")} out`
    )
  }

  return { collection: entry.collection, key }
}
