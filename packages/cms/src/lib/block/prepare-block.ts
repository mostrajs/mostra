import { AREA_RELATION } from "../area/constants/area-relations"
import { prepareAreas } from "../area/definition/prepare-areas"
import { buildConfigError } from "../config/build-config-error"
import { prepareLabels } from "../config/prepare-labels"
import { prepareFields } from "../field/definition/prepare-fields"
import { validateColumnNames } from "../model/validate-column-names"
import { validateColumnTypes } from "../model/validate-column-types"
import { validateDmlModel } from "../model/validate-dml-model"
import { describeModel } from "../model/describe-model"
import type { ModelDescription } from "../model/types/model-description"
import type { RegistryBlock } from "./types/block"
import { prepareBlockSections } from "./prepare-block-sections"
import { validateBlockFields } from "./validate-block-fields"
import { validateBlockRelation } from "./validate-block-relation"
import { BLOCK_COLUMNS, BLOCK_COLUMN_TYPES } from "./constants/block-columns"
import type { BlockConfig } from "../config/types/block"
import type { FieldDefaults } from "../field/types/field-defaults"

/**
 * Checks that a block does not declare its areas under `repeaters`, their earlier key, which a JS
 * config can still give and which would otherwise be dropped without a word.
 *
 * @param config - The block's config.
 * @param path - Where the config sits, for error messages.
 * @throws When the block has `repeaters`.
 */
const validateBlockAreasKey = (config: BlockConfig, path: string): void => {
  if ("repeaters" in config) {
    throw buildConfigError(`${path}: "repeaters" is now "areas"`)
  }
}

/**
 * Describes a block type from its model and checks the config against it, its texts prepared.
 *
 * @param config - The block's config.
 * @param areaModel - The area model.
 * @param blocks - The config's block types, which its areas may allow.
 * @param fieldDefaults - What the config gives every field.
 * @param translationNs - The config's `admin.translationNs`, which its texts' `t` takes.
 * @returns The block type.
 * @throws At the first problem of the model or the config.
 */
export const prepareBlock = (
  config: BlockConfig,
  areaModel: ModelDescription,
  blocks: BlockConfig[],
  fieldDefaults: FieldDefaults,
  translationNs: string | undefined
): RegistryBlock => {
  const path = `block "${config.slug}"`

  validateDmlModel(config.model, path)
  validateBlockAreasKey(config, path)

  const description = describeModel(config.model)

  validateColumnTypes(description, BLOCK_COLUMN_TYPES, path)
  validateColumnNames(description, [...BLOCK_COLUMNS, AREA_RELATION], path)
  validateBlockFields(config, path)

  const { fields, slugTransforms, schemas } = prepareFields(
    description,
    config,
    BLOCK_COLUMNS,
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
