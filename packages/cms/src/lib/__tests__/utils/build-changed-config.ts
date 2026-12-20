import type { CollectionConfig } from "../../config/admin-shared/types/collection"
import type { Config } from "../../config/types/config"
import { buildTestConfig } from "../fixtures"

/**
 * Builds the test config with one collection changed.
 *
 * @param slug - The collection's slug.
 * @param change - Changes the collection's config in place.
 * @returns The config.
 */
export const buildChangedConfig = (
  slug: string,
  change: (collection: CollectionConfig) => void
): Config => {
  const config = buildTestConfig()
  const collection = config.collections.find((entry) => entry.slug === slug)!

  change(collection)

  return config
}
