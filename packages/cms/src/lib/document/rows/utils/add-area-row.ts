import type { RegistryArea } from "../../../area"
import type { AreasWrite } from "../../types/areas-write"
import { generateEntityId } from "@medusajs/framework/utils"
import { findAreaRow } from "../../utils/find-area-row"
import { pushRow } from "./push-row"

/**
 * Finds the stored row of an area, or adds a new one to the creates when the area has none yet.
 *
 * @param areasWrite - The write so far.
 * @param area - The area.
 * @param parentId - The id of the block with the area, or `null` for a document's own area.
 * @returns The row's id.
 */
export const addAreaRow = (
  { registry, documentId, ownerColumn, storedAreaRows, write }: AreasWrite,
  area: RegistryArea,
  parentId: string | null
): string => {
  const storedRow = findAreaRow(storedAreaRows, area.name, parentId)

  if (storedRow) {
    return storedRow.id
  }

  const { key, idPrefix } = registry.areaModel!
  const id = generateEntityId(undefined, idPrefix)

  pushRow(write.create, key, {
    id,
    mostra_name: area.name,
    mostra_parent_id: parentId,
    [ownerColumn]: documentId,
  })

  return id
}
