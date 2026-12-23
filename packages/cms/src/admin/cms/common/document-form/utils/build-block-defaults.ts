import type { ClientBlock } from "../../../../../lib/block/admin-shared"
import { isAllowedInArea } from "../../../../../lib/area/admin-shared"
import type { BlockPlace } from "../../../../../lib/document/admin-shared"
import { buildFieldDefaults } from "../../field/utils/build-field-defaults"

/**
 * Turns a stored block into the values its card starts from: its id, its type, its fields' values and
 * its areas, already turned, an area without blocks as an empty list. A block of a type its area
 * does not allow keeps its id and type only, which is how a save sends it.
 *
 * @param block - The block as stored, its areas turned.
 * @param place - Its area and its type.
 * @returns The block's form values.
 */
export const buildBlockDefaults = (
  block: Record<string, unknown>,
  { area, type }: BlockPlace<ClientBlock>
): Record<string, unknown> => {
  const kept = { id: block.id, mostra_block_type: block.mostra_block_type }

  if (!type || !isAllowedInArea(area, type.slug)) {
    return kept
  }

  return {
    ...kept,
    ...buildFieldDefaults(type.fields, block),
    ...Object.fromEntries(
      type.areas.map(({ name }) => [name, block[name] ?? []])
    ),
  }
}
