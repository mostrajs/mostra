import type { RegistryArea } from "../../../area"
import type { StoreQueryInput } from "../../admin-shared/types/store-query"
import { listPublicFields } from "../../../field"

/**
 * Lists the paths a client may select under some areas, as Medusa's `AllowedFieldFilter` matches them:
 * each area, each block type it allows under it, and each of that type's public fields, then its
 * areas by the same rule, while the depth allows - `sections`, `sections.hero`,
 * `sections.hero.title`, `sections.grid.items.grid_item.title`.
 *
 * @param areas - The areas of a document or of a block type.
 * @param reach - The block types and the depth.
 * @param prefix - The path of the block holding the areas, with its dot; empty for a document.
 * @param level - The level of these areas: a document's are 1.
 * @returns The paths.
 */
export const listAreaPaths = (
  areas: RegistryArea[],
  reach: Pick<StoreQueryInput, "blocks" | "maxDepth">,
  prefix: string,
  level: number
): string[] =>
  areas.flatMap((area) => {
    const areaPath = `${prefix}${area.name}`
    const allowedBlocks = area.blocks.flatMap((slug) =>
      reach.blocks[slug] ? [reach.blocks[slug]] : []
    )

    return [
      areaPath,
      ...allowedBlocks.flatMap((block) => {
        const typePath = `${areaPath}.${block.slug}`

        return [
          typePath,
          ...listPublicFields(block.fields).map(
            (name) => `${typePath}.${name}`
          ),
          ...(level < reach.maxDepth
            ? listAreaPaths(block.areas, reach, `${typePath}.`, level + 1)
            : []),
        ]
      }),
    ]
  })
