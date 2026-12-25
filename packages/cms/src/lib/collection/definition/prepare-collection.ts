import {
  formatContentTypePath,
  prepareConfigText,
  prepareLabels,
  type CollectionConfig,
  type ConfigContext,
  FieldType,
  ValidationScopeMode,
} from "../../config"
import {
  COLLECTION_AREAS_RELATION,
  prepareAreas,
  validateAreaLink,
} from "../../area"
import { listValidationScopes, prepareFieldSections } from "../../layout"
import {
  isRequiredByModel,
  prepareFields,
  prepareLiveFields,
} from "../../field"
import { validateStatusColumn } from "../columns/validate-status-column"
import { prepareCollectionTable } from "../table/prepare-collection-table"
import { buildAdminListFilters } from "../table/build-admin-list-filters"
import { validateRelationshipTargets } from "./validate-relationship-targets"
import { buildCollectionRelations } from "./build-collection-relations"
import { validateSingleton } from "../singleton/validate-singleton"
import { prepareEditMode } from "../edit-mode/prepare-edit-mode"
import { listEditPlaces } from "../edit-mode/list-edit-places"
import { validateDocumentScope } from "../validation-scope/validate-document-scope"
import { validateSectionEdits } from "../edit-mode/validate-section-edits"
import { prepareScopeMode } from "../validation-scope/prepare-scope-mode"
import { validateScopeRules } from "../validation-scope/validate-scope-rules"
import { validateTableColumns } from "../table/validate-table-columns"
import {
  validateColumnNames,
  validateColumnTypes,
  validateDmlModel,
  describeModel,
  type ModelDescription,
} from "../../model"
import type { PreparedCollection } from "../admin-shared/types/collection"
import {
  PLUGIN_DOCUMENT_COLUMNS,
  DOCUMENT_COLUMN_TYPES,
} from "../constants/document-columns"
import { NON_SCALAR_DATA_TYPES } from "../constants/table"
import { buildStoreColumns } from "../store/build-store-columns"
import { validateFirstSaveColumns } from "../singleton/validate-first-save-columns"
import { buildIdsKeyRelations } from "./build-ids-key-relations"

/**
 * Describes a collection from its model and checks the config against it, its texts prepared. Its store
 * routes' query waits for every collection, as a relation's filter reads its target's fields:
 * `prepareStoreQueries` adds it.
 *
 * @param config - The collection's config.
 * @param areaModelDescription - The area model, `undefined` for a config with no areas.
 * @param context - The values every content type of the config reads: the block types its areas may
 * allow, every collection's config, which its relationships name, what it gives every field, and its
 * `admin.translationNs`, which a text's `t` takes.
 * @returns The collection.
 * @throws At the first problem of the model or the config.
 */
export const prepareCollection = (
  config: CollectionConfig,
  areaModelDescription: ModelDescription | undefined,
  context: ConfigContext
): Omit<PreparedCollection, "storeQuery"> => {
  const { blocks, collections, fieldDefaults, translationNs } = context
  const path = formatContentTypePath("collection", config.slug)

  validateDmlModel(config.model, path)

  const modelDescription = describeModel(config.model)
  const admin = config.admin ?? {}
  // A `belongsTo`'s foreign key is a column of the row too, which a table shows and a list orders by.
  const rowColumns = [
    ...modelDescription.columns,
    ...modelDescription.foreignKeyColumns,
  ]
  const columns = rowColumns
    .filter(({ dataType }) => !NON_SCALAR_DATA_TYPES.includes(dataType))
    .map(({ name }) => name)

  validateSingleton(config, path)
  const edit = prepareEditMode(config, path)
  const validationScopeMode = prepareScopeMode(config, path)
  validateColumnTypes(modelDescription, DOCUMENT_COLUMN_TYPES, path)
  validateStatusColumn(modelDescription, path)
  validateColumnNames(
    modelDescription,
    [...PLUGIN_DOCUMENT_COLUMNS, COLLECTION_AREAS_RELATION],
    path
  )

  const preparedFields = prepareFields(
    modelDescription,
    config,
    PLUGIN_DOCUMENT_COLUMNS,
    path,
    fieldDefaults,
    translationNs
  )
  const { slugTransforms, schemas } = preparedFields

  // The table names fields, so it is checked once they are.
  validateTableColumns(columns, config, path)

  validateRelationshipTargets(
    modelDescription,
    preparedFields.fields,
    collections,
    blocks,
    path
  )

  const fields =
    config.drafts === true
      ? preparedFields.fields
      : prepareLiveFields(preparedFields.fields)
  const areas = prepareAreas(
    config.areas,
    modelDescription,
    blocks,
    translationNs,
    path
  )
  const uniqueColumns = rowColumns
    .filter((column) => column.unique)
    .map(({ name }) => name)
  const areaLink =
    areas.length && areaModelDescription
      ? validateAreaLink(modelDescription, areaModelDescription, path)
      : undefined
  const sections = prepareFieldSections(
    fields,
    areas.map(({ name }) => name),
    uniqueColumns,
    admin.sections,
    validationScopeMode,
    { edit, singleton: config.singleton === true },
    translationNs,
    path
  )

  validateSectionEdits(config, path)

  const requiredColumns = rowColumns
    .filter((column) => {
      const fieldConfig = config.fields?.[column.name]

      return fieldConfig && isRequiredByModel(column, fieldConfig)
    })
    .map(({ name }) => name)
  const validationScopes = listValidationScopes(sections, validationScopeMode, {
    slugs: fields
      .filter(({ kind }) => kind === FieldType.SLUG)
      .map(({ name }) => name),
    requiredColumns,
  })

  if (config.singleton) {
    const places = listEditPlaces(sections)

    validateScopeRules(schemas.model, validationScopes, path)

    if (validationScopeMode === ValidationScopeMode.DOCUMENT) {
      validateDocumentScope(fields, areas, places, path)
    }

    validateFirstSaveColumns(requiredColumns, places, path)
  }

  const storeColumns = buildStoreColumns(
    fields,
    modelDescription.columns.some(({ name }) => name === "metadata")
  )

  return {
    // MedusaService names its generated methods after the key, which must be the model's name.
    key: modelDescription.name,
    slug: config.slug,
    idPrefix: modelDescription.idPrefix ?? "",
    labels: prepareLabels(config.labels, translationNs, path),
    drafts: config.drafts === true,
    singleton: config.singleton === true,
    inStore: config.store !== false,
    admin: {
      useAsTitle: admin.useAsTitle,
      table: prepareCollectionTable(config, translationNs, path),
      edit,
      description:
        admin.description === undefined
          ? undefined
          : prepareConfigText(
              admin.description,
              translationNs,
              `${path}: admin description`
            ),
      sections,
    },
    columns,
    uniqueColumns,
    fields,
    schemas,
    slugTransforms,
    areas,
    validationScopeMode,
    validationScopes,
    requiredColumns,
    idsKeyRelations: buildIdsKeyRelations(modelDescription, fields),
    relations: buildCollectionRelations(modelDescription, collections),
    areaLink,
    storeColumns,
    adminListFilters: buildAdminListFilters(fields),
  }
}
