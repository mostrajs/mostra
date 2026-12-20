import { formatContentTypePath } from "../config/utils/format-content-type-path"
import { buildConfigError } from "../config/build-config-error"
import { describeText } from "../config/describe-text"
import { AREA_PATH } from "../area/constants/config-path"
import { AREA_RELATION } from "../area/constants/area-relations"
import { prepareAreas } from "../area/definition/prepare-areas"
import { prepareLabels } from "../config/prepare-labels"
import { prepareFields } from "../field/definition/prepare-fields"
import { validateFieldSections } from "../layout/sections/validate-field-sections"
import { validateSectionScopes } from "../layout/validation-scope/validate-section-scopes"
import { prepareLayoutTexts } from "../layout/texts/prepare-layout-texts"
import { validateColumnNames } from "../model/validate-column-names"
import { validateColumnTypes } from "../model/validate-column-types"
import { validateDmlModel } from "../model/validate-dml-model"
import { describeModel } from "../model/describe-model"
import type { ModelDescription } from "../model/types/model-description"
import type { RegistryBlock } from "./types/block"
import { BLOCK_COLUMNS, BLOCK_COLUMN_TYPES } from "./constants/block-columns"
import type { BlockConfig } from "../config/types/block"
import type { LayoutBlockSectionConfig } from "../config/types/layout"
import type { ClientText } from "../config/types/text"
import type { ConfigContext } from "../config/types/config-context"
import type { RegistryField } from "../field/types/field"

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
 * Checks that a block holds no relationship field: the references of a document are read from the
 * collections' rows only, so a block's relation would point at a document nothing reports.
 *
 * @param config - The block's config.
 * @param path - Where the config sits, for error messages.
 * @throws At the first relationship field.
 */
const validateBlockFields = (config: BlockConfig, path: string): void => {
  const relationship = Object.entries(config.fields ?? {}).find(
    ([, field]) => field.type === "relationship"
  )

  if (relationship) {
    throw buildConfigError(
      `${path}: field "${relationship[0]}" is a relationship, which a block cannot hold`
    )
  }
}

/**
 * Checks the area model's `hasMany` to a block type and its cascade; the block's `mostra_area` back is checked
 * when the area model is found.
 *
 * @param model - The block's model.
 * @param areaModel - The area model.
 * @returns The area model's relation to the block type.
 * @throws When the relation or its cascade is missing.
 */
const validateBlockRelation = (
  model: ModelDescription,
  areaModel: ModelDescription
): string => {
  const relation = areaModel.relations.find(
    ({ type, target }) => type === "hasMany" && target === model.name
  )

  if (!relation) {
    throw buildConfigError(
      `${AREA_PATH}: ${areaModel.name} needs a hasMany to ${model.name}`
    )
  }

  if (!areaModel.cascades.includes(relation.name)) {
    throw buildConfigError(
      `${AREA_PATH}: ${areaModel.name} must cascade its delete to "${relation.name}"`
    )
  }

  return relation.name
}

/**
 * Checks that no section of a block card takes a `position` or `areas`, which a JS config can give: a
 * card has no columns and lays no areas out.
 *
 * @param sections - The sections, their texts prepared.
 * @param path - Where the config sits, for error messages.
 * @throws At the first section with either.
 */
const validateBlockSectionKeys = (
  sections: LayoutBlockSectionConfig<ClientText>[],
  path: string
): void => {
  for (const section of sections) {
    if ("position" in section || "areas" in section) {
      throw buildConfigError(
        `${path}: admin section "${describeText(section.label)}" of a block takes no position or areas`
      )
    }
  }
}

/**
 * Prepares a block card's sections - their texts, then the checks: fields only, since a card has no
 * columns and lays no areas out.
 *
 * @param fields - The fields of the block.
 * @param sections - Its `admin.sections`.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @returns The sections as the config lists them, their texts prepared.
 * @throws At the first section that does not fit, a JS config's `position` or `areas` included. Also at a
 * `validationScope` inside one, as a block is checked whole.
 */
const prepareBlockSections = (
  fields: RegistryField[],
  sections: LayoutBlockSectionConfig[],
  translationNs: string | undefined,
  path: string
): LayoutBlockSectionConfig<ClientText>[] => {
  // A block's section keeps its label required, which the texts' walk prepares and checks.
  const prepared = prepareLayoutTexts(
    sections,
    translationNs,
    path
  ) as LayoutBlockSectionConfig<ClientText>[]

  validateBlockSectionKeys(prepared, path)
  // A block's fields may stand outside its sections, before them on its card.
  validateFieldSections(
    fields,
    [],
    [],
    prepared,
    { fields: [], areas: [] },
    path
  )
  validateSectionScopes(prepared, "block", path)

  return prepared
}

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
