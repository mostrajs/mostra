import type { ClientCollection } from "../../collection/admin-shared/types/collection"
import type { Config } from "../../config/types/config"
import { prepareRegistry } from "../../registry/definition/prepare-registry"

/**
 * Builds a collection as the Admin receives it, with the block types and the depth of its areas.
 *
 * @param config - The CMS config.
 * @param slug - The collection's slug.
 * @returns The collection.
 */
export const buildClientCollection = (
  config: Config,
  slug: string
): ClientCollection => {
  const registry = prepareRegistry(config)

  return {
    ...registry.collections[slug],
    blocks: Object.values(registry.blocks),
    maxDepth: registry.maxDepth,
  } as unknown as ClientCollection
}
