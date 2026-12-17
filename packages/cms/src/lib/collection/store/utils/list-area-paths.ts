import type { RegistryArea } from "../../../area/types/area"
import type { StoreQueryInput } from "../../types/store-query"
import { listPublicFields } from "../../../field/definition/list-public-fields"

/**
 * Lists the paths a client may select under some areas, as Medusa's `AllowedFieldFilter` matches them:
 * each area, each block type it allows under it, and each of that type's public fields, then its
 * areas by the same rule, while the depth allows - `sections`, `sections.hero`,
 * `sections.hero.title`, `sections.grid.items.grid_item.title`.
 *
 * @param areas - The areas of a document or of a block type.
 * @param input - The block types and the depth.
 * @param prefix - The path of the block holding the areas, with its dot; empty for a document.
 * @param level - The level of these areas: a document's are 1.
 * @returns The paths.
 */
export const listAreaPaths = (
  areas: RegistryArea[],
  input: Pick<StoreQueryInput, "blocks" | "maxDepth">,
  prefix: string,
  level: number
): string[] =>
  areas.flatMap((area) => {
    const areaPath = `${prefix}${area.name}`
    const types = area.blocks.flatMap((slug) =>
      input.blocks[slug] ? [input.blocks[slug]] : []
    )

    return [
      areaPath,
      ...types.flatMap((block) => {
        const typePath = `${areaPath}.${block.slug}`

        return [
          typePath,
          ...listPublicFields(block.fields).map(
            (name) => `${typePath}.${name}`
          ),
          ...(level < input.maxDepth
            ? listAreaPaths(block.areas, input, `${typePath}.`, level + 1)
            : []),
        ]
      }),
    ]
  })
