import { AREA_PATH } from "../area"
import { buildConfigError } from "../config"
import type { ModelDescription } from "../model"

/**
 * Checks the area model's `hasMany` to a block type and its cascade; the block's `mostra_area` back is checked
 * when the area model is found.
 *
 * @param description - The description of the block's model.
 * @param areaModel - The area model.
 * @returns The area model's relation to the block type.
 * @throws When the relation or its cascade is missing.
 */
export const validateBlockRelation = (
  description: ModelDescription,
  areaModel: ModelDescription
): string => {
  const relation = areaModel.relations.find(
    ({ type, target }) => type === "hasMany" && target === description.name
  )

  if (!relation) {
    throw buildConfigError(
      `${AREA_PATH}: ${areaModel.name} needs a hasMany to ${description.name}`
    )
  }

  if (!areaModel.cascades.includes(relation.name)) {
    throw buildConfigError(
      `${AREA_PATH}: ${areaModel.name} must cascade its delete to "${relation.name}"`
    )
  }

  return relation.name
}
