import { buildConfigError } from "../../config"
import type { ModelRelation } from "../../model"
import {
  BLOCK_AREA_RELATION,
  COLLECTION_AREAS_RELATION,
} from "../constants/area-relations"
import { AREA_PATH } from "../constants/config-path"

/**
 * Checks that the `mostra_areas` and `mostra_area` relations point at one model, the area model.
 *
 * @param relations - The relations of the collections with areas and of the block types.
 * @throws When the relations point at more than one model.
 */
export const validateAreaTargets = (relations: ModelRelation[]): void => {
  const targets = [...new Set(relations.map(({ target }) => target))]

  if (targets.length > 1) {
    throw buildConfigError(
      `${AREA_PATH}: the "${COLLECTION_AREAS_RELATION}" and "${BLOCK_AREA_RELATION}" relations point at more than one model: ${targets.join(", ")}`
    )
  }
}
