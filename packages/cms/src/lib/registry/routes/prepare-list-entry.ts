import { type RouteEntryConfig, prepareConfigText } from "../../config"
import type { EntryTableContext } from "./prepare-entry-table"
import type { RegistryRouteEntry } from "../admin-shared/types/route"
import { prepareEntryTable } from "./prepare-entry-table"
import { validateEntryPosition } from "./validate-entry-position"
import { ColumnPosition } from "../../../shared/layout/constants/column-position"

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
  const position = entry.position ?? ColumnPosition.MAIN

  validateEntryPosition(position, where)

  return {
    collection: entry.collection,
    key,
    position: position as ColumnPosition,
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
