import { formatContentTypePath, type DmlModel, type Config } from "../../config"
import {
  BLOCK_AREA_RELATION,
  COLLECTION_AREAS_RELATION,
} from "../constants/area-relations"
import { getAreaRelation } from "./utils/get-area-relation"
import { validateAreaTargets } from "./validate-area-targets"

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
        getAreaRelation(
          model,
          COLLECTION_AREAS_RELATION,
          "hasMany",
          formatContentTypePath("collection", slug)
        )
      ),
    ...(config.blocks ?? []).map(({ slug, model }) =>
      getAreaRelation(
        model,
        BLOCK_AREA_RELATION,
        "belongsTo",
        formatContentTypePath("block", slug)
      )
    ),
  ]

  validateAreaTargets(relations)

  return relations[0]?.model
}
