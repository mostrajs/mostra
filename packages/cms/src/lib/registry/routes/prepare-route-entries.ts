import { buildConfigError } from "../../config/build-config-error"
import type { EntryTableContext } from "./prepare-entry-table"
import type { RegistryRouteEntry, PlacedRoute } from "../types/route"
import { prepareSingletonEntry } from "./prepare-singleton-entry"
import { prepareListEntry } from "./prepare-list-entry"

/**
 * Resolves the collections a route's page shows: each entry's key, the collection's slug unless given,
 * a list's column, heading and table, a singleton's key alone; and checks every key once on the page,
 * as a table's address names it.
 *
 * @param placed - The route, with its entries as objects.
 * @param context - The collections, their configs and the namespace.
 * @returns The entries, in order.
 * @throws At the first entry that does not fit, or a key the page names twice.
 */
export const prepareRouteEntries = (
  { route, entries }: PlacedRoute,
  context: EntryTableContext
): RegistryRouteEntry[] => {
  const where = `admin "routes" route "${route.slug}"`
  const seen: string[] = []

  return entries.map((entry) => {
    const at = `${where} collection "${entry.collection}"`
    const key = entry.key ?? entry.collection

    // A JS config can give anything here, which the types do not allow.
    if (typeof key !== "string" || !key.trim()) {
      throw buildConfigError(`${at} needs a "key" of text`)
    }

    if (seen.includes(key)) {
      throw buildConfigError(
        `${at} takes the key "${key}", which another collection of the page has: give one a "key" of its own`
      )
    }

    seen.push(key)

    return context.collections[entry.collection].singleton
      ? prepareSingletonEntry(entry, key, at)
      : prepareListEntry(entry, key, at, context)
  })
}
