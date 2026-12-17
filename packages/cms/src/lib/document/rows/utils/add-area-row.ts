import type { RegistryArea } from "../../../area/types/area"
import type { AreasWrite } from "../../types/areas-write"
import { generateEntityId } from "@medusajs/framework/utils"
import { findAreaRow } from "../../utils/find-area-row"
import { pushRow } from "./push-row"

/**
 * Finds the stored row of an area, or adds a new one to the creates when the area has none yet.
 *
 * @param context - The write so far.
 * @param area - The area.
 * @param parentId - The id of the block with the area, or `null` for a document's own area.
 * @returns The row's id.
 */
export const addAreaRow = (
  { registry, documentId, ownerColumn, storedRows, write }: AreasWrite,
  area: RegistryArea,
  parentId: string | null
): string => {
  const stored = findAreaRow(storedRows, area.name, parentId)

  if (stored) {
    return stored.id
  }

  const { key, idPrefix } = registry.area!
  const id = generateEntityId(undefined, idPrefix)

  pushRow(write.create, key, {
    id,
    mostra_name: area.name,
    mostra_parent_id: parentId,
    [ownerColumn]: documentId,
  })

  return id
}
