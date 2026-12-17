import type { Registry } from "../../../registry/types/registry"
import type { StoreAreaSelection } from "../../types/store-selection"
import type { RegistryArea } from "../../../area/types/area"
import { pushWholeArea, pushWholeBlock } from "./push-whole-area"
import { findAllowedBlock } from "./find-allowed-block"
import { addBlockSelection } from "./add-block-selection"
import { listPublicFields } from "../../../field/definition/list-public-fields"

/**
 * Adds the path below an area to its selection: nothing selects it whole, a block type selects that
 * type whole, a type and a field selects the field, a type and one of its areas goes on in that area. A
 * segment the area does not allow is left out, as Medusa's `allowed` already left it out.
 *
 * @param registry - The registry.
 * @param selection - The area's selection, which this fills.
 * @param area - The area.
 * @param segments - The path's segments below the area.
 * @param level - The area's level: a document's own areas are 1.
 */
export const pushAreaPath = (
  registry: Registry,
  selection: StoreAreaSelection,
  area: RegistryArea,
  segments: string[],
  level: number
): void => {
  const [slug, next, ...rest] = segments

  if (slug === undefined) {
    pushWholeArea(registry, selection, area, level)
    return
  }

  const block = findAllowedBlock(registry, area, slug)

  if (!block) {
    return
  }

  const blockSelection = addBlockSelection(selection, slug)

  if (next === undefined) {
    pushWholeBlock(registry, blockSelection, block, level)
    return
  }

  const blockArea = block.areas.find(({ name }) => name === next)

  if (blockArea && level < registry.maxDepth) {
    blockSelection.areas[next] ??= {}
    pushAreaPath(
      registry,
      blockSelection.areas[next],
      blockArea,
      rest,
      level + 1
    )
  } else if (!rest.length && listPublicFields(block.fields).includes(next)) {
    blockSelection.fields = [...new Set([...blockSelection.fields, next])]
  }
}
