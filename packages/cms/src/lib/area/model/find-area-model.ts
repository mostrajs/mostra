import { buildConfigError } from "../../config/build-config-error"
import { formatContentTypePath } from "../../config/utils/format-content-type-path"
import type { DmlModel } from "../../config/types/content-type"
import type { Config } from "../../config/types/config"
import { AREA_RELATION, AREAS_RELATION } from "../constants/area-relations"
import { AREA_PATH } from "../constants/config-path"
import { findAreaRelation } from "./utils/find-area-relation"

/**
 * Finds the area model as the target of the `mostra_areas` relation of each collection with areas and of the
 * `mostra_area` relation of each block type. The config does not name it.
 *
 * @param config - The project's CMS config.
 * @returns The area model, or `undefined` when nothing in the config holds areas or blocks.
 * @throws When a relation is missing, or the relations point at more than one model.
 */
export const findAreaModel = (config: Config): DmlModel | undefined => {
  const relations = [
    ...config.collections
      .filter(({ areas }) => Object.keys(areas ?? {}).length)
      .map(({ slug, model }) =>
        findAreaRelation(
          model,
          AREAS_RELATION,
          "hasMany",
          formatContentTypePath("collection", slug)
        )
      ),
    ...(config.blocks ?? []).map(({ slug, model }) =>
      findAreaRelation(
        model,
        AREA_RELATION,
        "belongsTo",
        formatContentTypePath("block", slug)
      )
    ),
  ]
  const targets = [...new Set(relations.map(({ target }) => target))]

  if (targets.length > 1) {
    throw buildConfigError(
      `${AREA_PATH}: the "${AREAS_RELATION}" and "${AREA_RELATION}" relations point at more than one model: ${targets.join(", ")}`
    )
  }

  return relations[0]?.model
}
