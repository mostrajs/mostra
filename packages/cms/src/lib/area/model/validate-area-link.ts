import { buildConfigError } from "../../config"
import { COLLECTION_AREAS_RELATION } from "../constants/area-relations"
import { AREA_PATH } from "../constants/config-path"
import type { ModelDescription } from "../../model"
import type { RegistryAreaLink } from "../admin-shared/types/area-model"
import { matchesColumn } from "./utils/matches-column"

/**
 * Checks the relations between a model with areas and the area model: the cascade of its `mostra_areas`, the
 * area model's nullable `belongsTo` back, and a check naming its owner column.
 *
 * @param description - The description of the model whose records hold the areas.
 * @param areaModel - The area model.
 * @param path - Where the config sits, for error messages.
 * @returns The owner column it matched.
 * @throws At the first relation, cascade or check missing.
 */
export const validateAreaLink = (
  description: ModelDescription,
  areaModel: ModelDescription,
  path: string
): RegistryAreaLink => {
  const ownerRelation = areaModel.relations.find(
    ({ type, target }) => type === "belongsTo" && target === description.name
  )

  if (!description.cascades.includes(COLLECTION_AREAS_RELATION)) {
    throw buildConfigError(
      `${path}: must cascade its delete to "${COLLECTION_AREAS_RELATION}"`
    )
  }

  if (!ownerRelation) {
    throw buildConfigError(
      `${AREA_PATH}: ${areaModel.name} needs a belongsTo to ${description.name}`
    )
  }

  const ownerColumn = ownerRelation.foreignKey!

  if (!ownerRelation.nullable) {
    throw buildConfigError(
      `${AREA_PATH}: the belongsTo "${ownerRelation.name}" of ${areaModel.name} must be nullable`
    )
  }

  if (!areaModel.checks.some((check) => matchesColumn(check, ownerColumn))) {
    throw buildConfigError(
      `${AREA_PATH}: a check of ${areaModel.name} must name its owner column "${ownerColumn}"`
    )
  }

  return { ownerColumn }
}
