import { normalizeSlug } from "../../../shared/slug/normalize-slug"
import { getFieldColumn } from "./utils/get-field-column"
import { findFieldRequired } from "../required/utils/find-field-required"
import { prepareField } from "./prepare-field"
import type { RegistryField } from "../admin-shared/types/field"
import { validateDefaultValue } from "../default-value/validate-default-value"
import { validateFieldColumn } from "./validate-field-column"
import { validateFieldSchema } from "../server-validation/validate-field-schema"
import { validateMetadataColumn } from "./validate-metadata-column"
import { validateModelSchema } from "../server-validation/validate-model-schema"
import { validateRequiredColumns } from "../required/validate-required-columns"
import { validateRelationshipField } from "./validate-relationship-field"
import { validateRequiredField } from "../required/validate-required-field"
import { validateSlugFields } from "./validate-slug-fields"
import { validateTextFields } from "./validate-text-fields"
import type { ModelDescription } from "../../model"
import {
  type ContentTypeConfig,
  type FieldDefaults,
  FieldType,
} from "../../config"
import { TIMESTAMP_COLUMNS } from "../constants/timestamp-columns"
import type { PreparedFields } from "../admin-shared/types/prepared-fields"

type FieldsConfig = Pick<
  ContentTypeConfig,
  "fields" | "serverValidation" | "serverPublishValidation"
>

/**
 * Builds the fields of a model from its config's `fields`, in their order, with their schemas and slug
 * functions, the same for a collection and a block. Each field carries when it must be filled, as its
 * schemas say. A column the config does not list is no field: the Admin does not show it and a write
 * refuses it, though a read still returns it.
 *
 * @param model - The model.
 * @param config - The `fields` of its config.
 * @param cmsColumns - The columns the plugin owns on this model.
 * @param path - Where the config sits, for error messages.
 * @param fieldDefaults - What the config gives every field: the `linkPolicy` a `url` field falls back to, and
 * the features a `richtext` field takes when it sets none.
 * @param translationNs - The config's `admin.translationNs`, which a field's texts' `t` takes.
 * @returns The fields, per field the slug function of its config, and the schemas of each field and of
 * the model.
 * @throws At the first field that does not fit the model, or at a `defaultValue` its field refuses. Also at a
 * column the model requires that no write could fill: the config does not list it, or its field may leave it
 * empty. Also at a model's rule that is not an object of its fields.
 */
export const prepareFields = (
  model: ModelDescription,
  config: FieldsConfig,
  cmsColumns: string[],
  path: string,
  fieldDefaults: FieldDefaults,
  translationNs: string | undefined
): PreparedFields => {
  const entries = Object.entries(config.fields ?? {})
  const managedColumns = [...TIMESTAMP_COLUMNS, ...cmsColumns, "metadata"]

  validateMetadataColumn(model, path)
  validateSlugFields(model, config, path)
  validateTextFields(config, path)

  const fields = entries.map(([name, fieldConfig]): RegistryField => {
    const column = getFieldColumn(model, name, path)

    validateFieldColumn(column, name, fieldConfig, managedColumns, path)
    validateRelationshipField(model, name, fieldConfig, path)

    const field = prepareField(
      column,
      fieldConfig,
      fieldDefaults,
      translationNs,
      path
    )

    validateFieldSchema(
      field,
      "serverValidation",
      fieldConfig.serverValidation,
      path
    )
    validateFieldSchema(
      field,
      "serverPublishValidation",
      fieldConfig.serverPublishValidation,
      path
    )
    validateDefaultValue(column, fieldConfig, field, path)

    const required = findFieldRequired({
      save: fieldConfig.serverValidation,
      publish: fieldConfig.serverPublishValidation,
    })

    validateRequiredField(column, fieldConfig, required, path)

    return required ? { ...field, required } : field
  })

  validateModelSchema(fields, "serverValidation", config.serverValidation, path)
  validateModelSchema(
    fields,
    "serverPublishValidation",
    config.serverPublishValidation,
    path
  )

  validateRequiredColumns(model, fields, managedColumns, path)

  return {
    fields,
    slugTransforms: Object.fromEntries(
      entries.flatMap(([name, fieldConfig]) =>
        fieldConfig.type === FieldType.SLUG
          ? [[name, fieldConfig.serverTransform ?? normalizeSlug]]
          : []
      )
    ),
    schemas: {
      fields: Object.fromEntries(
        entries.flatMap(([name, fieldConfig]) =>
          fieldConfig.serverValidation || fieldConfig.serverPublishValidation
            ? [
                [
                  name,
                  {
                    save: fieldConfig.serverValidation,
                    publish: fieldConfig.serverPublishValidation,
                  },
                ],
              ]
            : []
        )
      ),
      model: {
        save: config.serverValidation,
        publish: config.serverPublishValidation,
      },
    },
  }
}
