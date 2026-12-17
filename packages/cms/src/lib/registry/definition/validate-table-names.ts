import { DmlEntity, parseEntityName } from "@medusajs/framework/utils"
import {
  AREA_RELATION,
  AREAS_RELATION,
} from "../../area/constants/area-relations"
import { PATH as AREA_PATH } from "../../area/constants/config-path"
import { buildConfigError } from "../../config/build-config-error"
import { RESERVED_PREFIX } from "../../config/constants/reserved-prefix"
import type { Config } from "../../config/types/config"
import type { DmlModel } from "../../config/types/content-type"
import { describeModel } from "../../model/describe-model"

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
const listModels = (config: Config): ModelEntry[] => {
  const entries = [
    ...config.collections.map(({ slug, model, areas }) => ({
      path: `collection "${slug}"`,
      model,
      areaRelation: Object.keys(areas ?? {}).length
        ? AREAS_RELATION
        : undefined,
    })),
    ...(config.blocks ?? []).map(({ slug, model }) => ({
      path: `block "${slug}"`,
      model,
      areaRelation: AREA_RELATION,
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

/**
 * Checks that no registered model has a table whose name starts with the prefix of Mostra's packages.
 *
 * It reads the table's name as Medusa writes it to the database: in snake_case, without its schema.
 *
 * @param config - The project's CMS config.
 * @throws At the first model with such a table.
 */
export const validateTableNames = (config: Config): void => {
  for (const { path, model } of listModels(config)) {
    const { modelName, tableNameWithoutSchema: table } = parseEntityName(model)

    if (table.startsWith(RESERVED_PREFIX)) {
      throw buildConfigError(
        `${path}: the table "${table}" of ${modelName} starts with "${RESERVED_PREFIX}", a prefix that belongs to Mostra. Give the table a name of your own`
      )
    }
  }
}
