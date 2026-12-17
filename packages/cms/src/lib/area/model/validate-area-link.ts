import { buildConfigError } from "../../config/build-config-error"
import { AREAS_RELATION } from "../constants/area-relations"
import { AREA_PATH } from "../constants/config-path"
import type { ModelDescription } from "../../model/types/model-description"
import type { RegistryAreaLink } from "../types/area-model"
import { matchesColumn } from "./utils/matches-column"

/**
 * Checks the relations between a model with areas and the area model: the cascade of its `mostra_areas`, the
 * area model's nullable `belongsTo` back, and a check naming its owner column.
 *
 * @param model - The model whose records hold the areas.
 * @param areaModel - The area model.
 * @param path - Where the config sits, for error messages.
 * @returns The owner column it matched.
 * @throws At the first relation, cascade or check missing.
 */
export const validateAreaLink = (
  model: ModelDescription,
  areaModel: ModelDescription,
  path: string
): RegistryAreaLink => {
  const owner = areaModel.relations.find(
    ({ type, target }) => type === "belongsTo" && target === model.name
  )

  if (!model.cascades.includes(AREAS_RELATION)) {
    throw buildConfigError(
      `${path}: must cascade its delete to "${AREAS_RELATION}"`
    )
  }

  if (!owner) {
    throw buildConfigError(
      `${AREA_PATH}: ${areaModel.name} needs a belongsTo to ${model.name}`
    )
  }

  const ownerColumn = owner.foreignKey!

  if (!owner.nullable) {
    throw buildConfigError(
      `${AREA_PATH}: the belongsTo "${owner.name}" of ${areaModel.name} must be nullable`
    )
  }

  if (!areaModel.checks.some((check) => matchesColumn(check, ownerColumn))) {
    throw buildConfigError(
      `${AREA_PATH}: a check of ${areaModel.name} must name its owner column "${ownerColumn}"`
    )
  }

  return { ownerColumn }
}
