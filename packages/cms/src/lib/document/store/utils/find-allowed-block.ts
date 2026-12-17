import type { Registry } from "../../../registry/types/registry"
import type { RegistryArea } from "../../../area/types/area"
import type { RegistryBlock } from "../../../block/types/block"

/**
 * Finds a block type an area allows.
 *
 * @param registry - The registry.
 * @param area - The area.
 * @param slug - The block type's slug.
 * @returns The block type, or `undefined` when the area does not allow it.
 */
export const findAllowedBlock = (
  registry: Registry,
  area: RegistryArea,
  slug: string
): RegistryBlock | undefined =>
  area.blocks.includes(slug) ? registry.blocks[slug] : undefined
