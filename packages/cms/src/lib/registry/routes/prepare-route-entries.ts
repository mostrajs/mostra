import type { EntryTableContext } from "./prepare-entry-table"
import type {
  RegistryRouteEntry,
  PlacedRoute,
} from "../admin-shared/types/route"
import { prepareSingletonEntry } from "./prepare-singleton-entry"
import { prepareListEntry } from "./prepare-list-entry"
import { validateRouteEntryKey } from "./validate-route-entry-key"

/**
 * Resolves the collections a route's page shows: each entry's key, the collection's slug unless given,
 * a list's column, heading and table, a singleton's key alone; and checks every key once on the page,
 * as a table's address names it.
 *
 * @param placedRoute - The route, with its entries as objects.
 * @param context - The collections, their configs and the namespace.
 * @returns The entries, in order.
 * @throws At the first entry that does not fit, or a key the page names twice.
 */
export const prepareRouteEntries = (
  { route, entries }: PlacedRoute,
  context: EntryTableContext
): RegistryRouteEntry[] => {
  const where = `admin "routes" route "${route.slug}"`
  const seenKeys: string[] = []

  return entries.map((entry) => {
    const entryPlace = `${where} collection "${entry.collection}"`
    const key = entry.key ?? entry.collection

    validateRouteEntryKey(key, seenKeys, entryPlace)
    seenKeys.push(key)

    return context.collections[entry.collection].singleton
      ? prepareSingletonEntry(entry, key, entryPlace)
      : prepareListEntry(entry, key, entryPlace, context)
  })
}
