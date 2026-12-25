import {
  formatContentTypePath,
  prepareLabels,
  type BlockConfig,
  type ConfigContext,
} from "../config"
import { BLOCK_AREA_RELATION, prepareAreas } from "../area"
import { prepareFields } from "../field"
import {
  validateColumnNames,
  validateColumnTypes,
  validateDmlModel,
  describeModel,
  type ModelDescription,
} from "../model"
import type { RegistryBlock } from "./admin-shared/types/block"
import {
  BLOCK_COLUMN_NAMES,
  BLOCK_COLUMN_TYPES,
} from "./constants/block-column-types"
import { prepareBlockSections } from "./prepare-block-sections"
import { validateBlockAreasKey } from "./validate-block-areas-key"
import { validateBlockRelationships } from "./validate-block-relationships"
import { validateBlockRelation } from "./validate-block-relation"

/**
 * Describes a block type from its model and checks the config against it, its texts prepared.
 *
 * @param config - The block's config.
 * @param areaModel - The area model.
 * @param context - The values every content type of the config reads: the block types its areas may
 * allow, what it gives every field, and its `admin.translationNs`, which a text's `t` takes.
 * @returns The block type.
 * @throws At the first problem of the model or the config.
 */
export const prepareBlock = (
  config: BlockConfig,
  areaModel: ModelDescription,
  context: ConfigContext
): RegistryBlock => {
  const { blocks, fieldDefaults, translationNs } = context
  const path = formatContentTypePath("block", config.slug)

  validateDmlModel(config.model, path)
  validateBlockAreasKey(config, path)

  const description = describeModel(config.model)

  validateColumnTypes(description, BLOCK_COLUMN_TYPES, path)
  validateColumnNames(
    description,
    [...BLOCK_COLUMN_NAMES, BLOCK_AREA_RELATION],
    path
  )
  validateBlockRelationships(config, path)

  const { fields, slugTransforms, schemas } = prepareFields(
    description,
    config,
    BLOCK_COLUMN_NAMES,
    path,
    fieldDefaults,
    translationNs
  )

  return {
    key: description.name,
    slug: config.slug,
    idPrefix: description.idPrefix ?? "",
    labels: prepareLabels(config.labels, translationNs, path),
    relation: validateBlockRelation(description, areaModel),
    fields,
    slugTransforms,
    schemas,
    areas: prepareAreas(config.areas, description, blocks, translationNs, path),
    admin: {
      sections: prepareBlockSections(
        fields,
        config.admin?.sections ?? [],
        translationNs,
        path
      ),
    },
  }
}
