import type { Registry } from "../../../registry/types/registry"
import type {
  StoreAreaSelection,
  StoreBlockSelection,
} from "../../types/store-selection"
import type { RegistryArea } from "../../../area/types/area"
import { addBlockSelection } from "./add-block-selection"
import type { RegistryBlock } from "../../../block/types/block"
import { listPublicFields } from "../../../field/definition/list-public-fields"

/**
 * Selects a whole area: every block type it allows, each whole.
 *
 * @param registry - The registry.
 * @param selection - The area's selection, which this fills.
 * @param area - The area.
 * @param level - Its level: a document's own areas are 1.
 */
export const pushWholeArea = (
  registry: Registry,
  selection: StoreAreaSelection,
  area: RegistryArea,
  level: number
): void => {
  for (const slug of area.blocks) {
    const block = registry.blocks[slug]

    if (block) {
      pushWholeBlock(registry, addBlockSelection(selection, slug), block, level)
    }
  }
}

/**
 * Selects a whole block type: its public fields, and its areas whole while the depth allows.
 *
 * @param registry - The registry.
 * @param selection - The block type's selection, which this fills.
 * @param block - The block type.
 * @param level - The level of the area holding it.
 */
export const pushWholeBlock = (
  registry: Registry,
  selection: StoreBlockSelection,
  block: RegistryBlock,
  level: number
): void => {
  selection.fields = [
    ...new Set([...selection.fields, ...listPublicFields(block.fields)]),
  ]

  if (level < registry.maxDepth) {
    for (const blockArea of block.areas) {
      selection.areas[blockArea.name] ??= {}
      pushWholeArea(
        registry,
        selection.areas[blockArea.name],
        blockArea,
        level + 1
      )
    }
  }
}
