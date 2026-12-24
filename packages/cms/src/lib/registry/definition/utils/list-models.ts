import {
  formatContentTypePath,
  type DmlModel,
  type Config,
} from "../../../config"
import {
  COLLECTION_AREAS_RELATION,
  BLOCK_AREA_RELATION,
  AREA_PATH,
} from "../../../area"
import { DmlEntity } from "@medusajs/framework/utils"
import { describeModel } from "../../../model"

/** A registered model, with where the config holds it, for error messages. */
type ModelEntry = { path: string; model: DmlModel }

/**
 * Lists the models the config registers: each collection's, each block type's, and the area model their
 * relations point at.
 *
 * A model that is not a DML model, or that lacks its area relation, is passed over: `prepareRegistry`
 * reports both.
 *
 * @param config - The project's CMS config.
 * @returns The models, the area model once per relation to it.
 */
export const listModels = (config: Config): ModelEntry[] => {
  const entries = [
    ...config.collections.map(({ slug, model, areas }) => ({
      path: formatContentTypePath("collection", slug),
      model,
      areaRelation: Object.keys(areas ?? {}).length
        ? COLLECTION_AREAS_RELATION
        : undefined,
    })),
    ...(config.blocks ?? []).map(({ slug, model }) => ({
      path: formatContentTypePath("block", slug),
      model,
      areaRelation: BLOCK_AREA_RELATION,
    })),
  ].filter(({ model }) => DmlEntity.isDmlEntity(model))

  return [
    ...entries,
    ...entries.flatMap(({ model, areaRelation }) =>
      describeModel(model)
        .relations.filter(({ name }) => name === areaRelation)
        .map((relation) => ({ path: AREA_PATH, model: relation.model }))
    ),
  ]
}
