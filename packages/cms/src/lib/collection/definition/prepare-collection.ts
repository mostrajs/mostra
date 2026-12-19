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
import { listStoreColumns } from "../store/list-store-columns"
import { prepareCollectionTable } from "../table/prepare-collection-table"
import { buildAdminListFilters } from "../table/build-admin-list-filters"
import { prepareStoreQuery } from "../store/prepare-store-query"
import type { StoreQueryInput } from "../types/store-query"
import { validateRelationshipTargets } from "./validate-relationship-targets"
import { buildIdsKeyRelations } from "./build-ids-key-relations"
import { buildCollectionRelations } from "./build-collection-relations"
import { validateSingleton } from "../singleton/validate-singleton"
import { prepareEditMode } from "../edit-mode/prepare-edit-mode"
import { listEditPlaces } from "../edit-mode/list-edit-places"
import { validateDocumentScope } from "../validation-scope/validate-document-scope"
import { validateFirstSaveColumns } from "../singleton/validate-first-save-columns"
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
import {
  DOCUMENT_COLUMNS,
  DOCUMENT_COLUMN_TYPES,
} from "../constants/document-columns"
import type { CollectionConfig } from "../../config/types/collection"
import type { BlockConfig } from "../../config/types/block"
import { NON_SCALAR_TYPES } from "../constants/table"
import type { FieldDefaults } from "../../field/types/field-defaults"

/**
 * Describes a collection from its model and checks the config against it, its texts prepared.
 *
 * @param config - The collection's config.
 * @param areaModel - The area model, `undefined` for a config with no areas.
 * @param blocks - The config's block types, which its areas may allow.
 * @param fieldDefaults - What the config gives every field.
 * @param reach - The registry's block types and how deep areas nest, which the store's queries follow.
 * @param collections - Every collection's config, in config order, which its relationships name.
 * @param translationNs - The config's `admin.translationNs`, which its texts' `t` takes.
 * @returns The collection.
 * @throws At the first problem of the model or the config.
 */
export const prepareCollection = (
  config: CollectionConfig,
  areaModel: ModelDescription | undefined,
  blocks: BlockConfig[],
  fieldDefaults: FieldDefaults,
  reach: Pick<StoreQueryInput, "blocks" | "maxDepth">,
  collections: CollectionConfig[],
  translationNs: string | undefined
): PreparedCollection => {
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
    storeQuery: prepareStoreQuery(
      {
        fields,
        columns: storeColumns,
        areas,
        ...reach,
      },
      config.store || undefined,
      path
    ),
  }
}
