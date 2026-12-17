import type { RouteEntryConfig } from "../../config/types/route"
import type { EntryTableContext } from "./prepare-entry-table"
import type { RegistryRouteEntry } from "../types/route"
import { buildConfigError } from "../../config/build-config-error"
import { prepareConfigText } from "../../config/prepare-config-text"
import { prepareEntryTable } from "./prepare-entry-table"

/**
 * Resolves a list's entry: its key, its column, `main` by default, its table's heading and description
 * when given, and its table, the collection's own with the entry's settings in place.
 *
 * @param entry - The entry, as the config gave it.
 * @param key - The entry's key, its default filled in.
 * @param where - The entry's place, for error messages.
 * @param context - The collections, their configs and the namespace.
 * @returns The entry.
 * @throws When its column is neither `main` nor `side`, a text does not fit, or its table does not fit.
 */
export const prepareListEntry = (
  entry: RouteEntryConfig,
  key: string,
  where: string,
  context: EntryTableContext
): RegistryRouteEntry => {
  const position = entry.position ?? "main"

  if (position !== "main" && position !== "side") {
    throw buildConfigError(`${where} "position" must be main or side`)
  }

  return {
    collection: entry.collection,
    key,
    position,
    ...(entry.label !== undefined && {
      label: prepareConfigText(
        entry.label,
        context.translationNs,
        `${where} label`
      ),
    }),
    ...(entry.description !== undefined && {
      description: prepareConfigText(
        entry.description,
        context.translationNs,
        `${where} description`
      ),
    }),
    table: prepareEntryTable(entry.collection, entry, where, context),
  }
}
