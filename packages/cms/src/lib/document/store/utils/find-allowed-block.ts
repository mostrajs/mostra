import type { Registry } from "../../../registry"
import { isAllowedInArea, type RegistryArea } from "../../../area"
import type { RegistryBlock } from "../../../block"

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
  isAllowedInArea(area, slug) ? registry.blocks[slug] : undefined
