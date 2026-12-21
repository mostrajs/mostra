import {
  buildConfigError,
  type ClientText,
  type CollectionConfig,
  type TableConfig,
} from "../../config"
import type { PreparedCollection } from "../../collection"

/** What a list entry's collection matched: the collection, its config and its table. */
export type EntryCollection = {
  /** The collection, prepared. */
  target: PreparedCollection
  /** The collection's config, which the entry's table is checked against. */
  targetConfig: CollectionConfig
  /** The collection's own table. */
  table: TableConfig<ClientText>
}

/**
 * Checks the collection a list entry names: a registered collection that is no singleton, as a list
 * shows a table and a singleton has none.
 *
 * @param collection - The slug of the collection the entry names.
 * @param collections - Every collection, by slug.
 * @param configs - Every collection's config.
 * @param where - The entry's place, for error messages.
 * @returns The collection, its config and its table.
 * @throws When it names no collection, or a singleton.
 */
export const validateEntryCollection = (
  collection: string,
  collections: Record<string, PreparedCollection>,
  configs: CollectionConfig[],
  where: string
): EntryCollection => {
  const target = collections[collection]
  const targetConfig = configs.find(({ slug }) => slug === collection)

  if (!target || !targetConfig) {
    throw buildConfigError(
      `${where} "collection" "${collection}" is not a collection`
    )
  }

  // Every collection but a singleton has a table.
  if (!target.admin.table) {
    throw buildConfigError(
      `${where} cannot show the singleton "${target.slug}", which has no table`
    )
  }

  return { target, targetConfig, table: target.admin.table }
}
