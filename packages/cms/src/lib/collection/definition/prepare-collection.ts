import { formatContentTypePath } from "../../config/utils/format-content-type-path"
import { AREAS_RELATION } from "../../area/constants/area-relations"
import { prepareAreas } from "../../area/definition/prepare-areas"
import { prepareConfigText } from "../../config/prepare-config-text"
import { prepareLabels } from "../../config/prepare-labels"
import { validateAreaLink } from "../../area/model/validate-area-link"
import { listValidationScopes } from "../../layout/validation-scope/list-validation-scopes"
import { prepareFieldSections } from "../../layout/sections/prepare-field-sections"
import { isRequiredByModel } from "../../field/required/utils/is-required-by-model"
import { prepareFields } from "../../field/definition/prepare-fields"
import { prepareLiveFields } from "../../field/definition/prepare-live-fields"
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
import { validateColumnNames } from "../../model/validate-column-names"
import { validateColumnTypes } from "../../model/validate-column-types"
import { validateDmlModel } from "../../model/validate-dml-model"
import { describeModel } from "../../model/describe-model"
import type { ModelDescription } from "../../model/types/model-description"
import type { PreparedCollection } from "../types/collection"
import type { StoreColumns } from "../types/store-query"
import {
  DOCUMENT_AUTHORSHIP_COLUMNS,
  DOCUMENT_COLUMNS,
  DOCUMENT_COLUMN_TYPES,
  DOCUMENT_STORE_COLUMNS,
} from "../constants/document-columns"
import type { CollectionConfig } from "../../config/types/collection"
import { NON_SCALAR_TYPES } from "../constants/table"
import type { ConfigContext } from "../../config/types/config-context"
import type { RegistryField } from "../../field/types/field"
import { listPublicFields } from "../../field/definition/list-public-fields"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks that a singleton edited in more than one place has no field its column requires. The first save
 * writes the document's row, so a save from any other place would fail without that field.
 *
 * @param requiredColumns - The singleton's fields whose column the model requires.
 * @param places - The places it is edited in, from `listEditPlaces`.
 * @param path - Where the config sits, for error messages.
 * @throws At the first such field, when there is more than one place.
 */
const validateFirstSaveColumns = (
  requiredColumns: string[],
  places: string[][],
  path: string
): void => {
  if (places.length > 1 && requiredColumns.length) {
    throw buildConfigError(
      `${path}: "${requiredColumns[0]}" is required by its column, which blocks the first save of every other section. Make the column nullable and keep the field's "serverValidation"`
    )
  }
}

/**
 * Lists a collection's columns the store answers. By default: the document's own, with its status and
 * publish date, `metadata` when the model has it, which the store answers whole, and the public fields.
 * When `fields` names them, the document's authorship too, the ids of the Admin users who created and last
 * updated it.
 *
 * @param fields - The collection's fields.
 * @param hasMetadata - Whether the model has a `metadata` column.
 * @returns The default and the allowed column names.
 */
const listStoreColumns = (
  fields: RegistryField[],
  hasMetadata: boolean
): StoreColumns => {
  const metadata = hasMetadata ? ["metadata"] : []
  const defaults = [
    ...DOCUMENT_STORE_COLUMNS,
    ...metadata,
    ...listPublicFields(fields),
  ]

  return { defaults, allowed: [...defaults, ...DOCUMENT_AUTHORSHIP_COLUMNS] }
}

/**
 * Builds the map from each `manyToMany` field's key of ids to the relation it writes and reads, e.g.
 * `{ tag_ids: "tags" }`. A `manyToMany` the config lists no field for is left out, so no read loads it.
 *
 * @param model - The collection's model.
 * @param fields - The collection's fields.
 * @returns The relations by key.
 */
const buildIdsKeyRelations = (
  model: ModelDescription,
  fields: RegistryField[]
): Record<string, string> => {
  const fieldNames = new Set(fields.map(({ name }) => name))
  const relations: Record<string, string> = {}

  for (const { name, idsKey } of model.relations) {
    if (idsKey && fieldNames.has(idsKey)) {
      relations[idsKey] = name
    }
  }

  return relations
}

/**
 * Describes a collection from its model and checks the config against it, its texts prepared. Its store
 * routes' query waits for every collection, as a relation's filter reads its target's fields:
 * `prepareStoreQueries` adds it.
 *
 * @param config - The collection's config.
 * @param areaModel - The area model, `undefined` for a config with no areas.
 * @param context - The values every content type of the config reads: the block types its areas may
 * allow, every collection's config, which its relationships name, what it gives every field, and its
 * `admin.translationNs`, which a text's `t` takes.
 * @returns The collection.
 * @throws At the first problem of the model or the config.
 */
export const prepareCollection = (
  config: CollectionConfig,
  areaModel: ModelDescription | undefined,
  context: ConfigContext
): Omit<PreparedCollection, "storeQuery"> => {
  const { blocks, collections, fieldDefaults, translationNs } = context
  const path = formatContentTypePath("collection", config.slug)

  validateDmlModel(config.model, path)

  const description = describeModel(config.model)
  const admin = config.admin ?? {}
  // A `belongsTo`'s foreign key is a column of the row too, which a table shows and a list orders by.
  const rowColumns = [...description.columns, ...description.foreignKeyColumns]
  const columns = rowColumns
    .filter(({ dataType }) => !NON_SCALAR_TYPES.includes(dataType))
    .map(({ name }) => name)

  validateSingleton(config, path)
  const edit = prepareEditMode(config, path)
  const validationScopeMode = prepareScopeMode(config, path)
  validateColumnTypes(description, DOCUMENT_COLUMN_TYPES, path)
  validateStatusColumn(description, path)
  validateColumnNames(description, [...DOCUMENT_COLUMNS, AREAS_RELATION], path)

  const prepared = prepareFields(
    description,
    config,
    DOCUMENT_COLUMNS,
    path,
    fieldDefaults,
    translationNs
  )
  const { slugTransforms, schemas } = prepared

  // The table names fields, so it is checked once they are.
  validateTableColumns(columns, config, path)

  validateRelationshipTargets(
    description,
    prepared.fields,
    collections,
    blocks,
    path
  )

  const fields =
    config.drafts === true
      ? prepared.fields
      : prepareLiveFields(prepared.fields)
  const areas = prepareAreas(
    config.areas,
    description,
    blocks,
    translationNs,
    path
  )
  const unique = rowColumns
    .filter((column) => column.unique)
    .map(({ name }) => name)
  const areaLink =
    areas.length && areaModel
      ? validateAreaLink(description, areaModel, path)
      : undefined
  const sections = prepareFieldSections(
    fields,
    areas.map(({ name }) => name),
    unique,
    admin.sections,
    validationScopeMode,
    { edit, singleton: config.singleton === true },
    translationNs,
    path
  )

  validateSectionEdits(config, path)

  const requiredColumns = rowColumns
    .filter((column) => {
      const field = config.fields?.[column.name]

      return field && isRequiredByModel(column, field)
    })
    .map(({ name }) => name)
  const validationScopes = listValidationScopes(sections, validationScopeMode, {
    slugs: fields.filter(({ kind }) => kind === "slug").map(({ name }) => name),
    requiredColumns,
  })

  if (config.singleton) {
    const places = listEditPlaces(sections)

    validateScopeRules(schemas.model, validationScopes, path)

    if (validationScopeMode === "document") {
      validateDocumentScope(fields, areas, places, path)
    }

    validateFirstSaveColumns(requiredColumns, places, path)
  }

  const storeColumns = listStoreColumns(
    fields,
    description.columns.some(({ name }) => name === "metadata")
  )

  return {
    // MedusaService names its generated methods after the key, which must be the model's name.
    key: description.name,
    slug: config.slug,
    idPrefix: description.idPrefix ?? "",
    labels: prepareLabels(config.labels, translationNs, path),
    drafts: config.drafts === true,
    singleton: config.singleton === true,
    store: config.store !== false,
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
    unique,
    fields,
    schemas,
    slugTransforms,
    areas,
    validationScopeMode,
    validationScopes,
    requiredColumns,
    idsKeyRelations: buildIdsKeyRelations(description, fields),
    relations: buildCollectionRelations(description, collections),
    areaLink,
    storeColumns,
    adminListFilters: buildAdminListFilters(fields),
  }
}
