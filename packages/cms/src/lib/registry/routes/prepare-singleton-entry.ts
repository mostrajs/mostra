import type { RouteEntryConfig } from "../../config"
import type { RegistryRouteEntry } from "../admin-shared/types/route"
import { validateSingletonEntry } from "./validate-singleton-entry"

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
  validateSingletonEntry(entry, where)

  return { collection: entry.collection, key }
}
