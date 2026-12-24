import {
  prepareConfigText,
  type FieldConfig,
  type FieldDefaults,
} from "../../config"
import type { ModelColumn } from "../../model"
import { FIELD_TYPES } from "../constants/field-types"
import { prepareLinkPolicy } from "../link-policy/prepare-link-policy"
import { prepareRichTextFeatures } from "../rich-text/prepare-rich-text-features"
import { DEFAULT_FEATURES } from "../../../shared/rich-text/features/constants/default-features"
import type { RegistryField } from "../admin-shared/types/field"
import { DEFAULT_MEDIA_MIME_TYPES } from "../constants/media-field"
import { prepareFieldOptions } from "./prepare-field-options"

/**
 * Describes a column as a field, its texts prepared.
 *
 * @param column - The column.
 * @param fieldConfig - The field's config.
 * @param fieldDefaults - What the config gives every field.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @returns The field.
 * @throws At a `url` field whose `linkPolicy` cannot be used, or a `richtext` field whose features
 * cannot.
 */
export const prepareField = (
  column: ModelColumn,
  fieldConfig: FieldConfig,
  fieldDefaults: FieldDefaults,
  translationNs: string | undefined,
  path: string
): RegistryField => ({
  name: column.name,
  kind: FIELD_TYPES[fieldConfig.type].kind,
  label: prepareConfigText(
    fieldConfig.label,
    translationNs,
    `${path}: field "${column.name}" label`
  ),
  ...(fieldConfig.store && { store: fieldConfig.store }),
  description:
    fieldConfig.admin?.description === undefined
      ? undefined
      : prepareConfigText(
          fieldConfig.admin.description,
          translationNs,
          `${path}: field "${column.name}" description`
        ),
  searchable: column.searchable,
  translatable: column.translatable,
  nullable: column.nullable,
  ...("defaultValue" in fieldConfig && {
    defaultValue: fieldConfig.defaultValue,
  }),
  multiline: fieldConfig.type === "textarea",
  ...((fieldConfig.type === "text" || fieldConfig.type === "textarea") && {
    recommendedLength: fieldConfig.admin?.recommendedLength,
    placeholderFrom: fieldConfig.admin?.placeholderFrom,
  }),
  options:
    fieldConfig.type === "select" || fieldConfig.type === "combobox"
      ? prepareFieldOptions(
          fieldConfig.options,
          translationNs,
          `${path}: field "${column.name}"`
        )
      : fieldConfig.type === "relationship"
        ? fieldConfig.options
        : undefined,
  ...((fieldConfig.type === "select" || fieldConfig.type === "combobox") && {
    clearable: fieldConfig.admin?.clearable ?? column.nullable,
  }),
  ...(fieldConfig.type === "relationship" && {
    relationTo: fieldConfig.relationTo,
    // A `manyToMany`'s key of ids is the one array column a relationship takes.
    multiple: column.dataType === "array",
  }),
  from: fieldConfig.type === "slug" ? fieldConfig.from : undefined,
  transformSource:
    fieldConfig.type === "slug"
      ? fieldConfig.serverTransform
        ? "custom"
        : "default"
      : undefined,
  lockOnEdit:
    fieldConfig.type === "slug"
      ? fieldConfig.admin?.lockOnEdit !== false
      : undefined,
  ...(fieldConfig.type === "media" && {
    stores: fieldConfig.stores,
    mimeTypes: fieldConfig.admin?.mimeTypes ?? DEFAULT_MEDIA_MIME_TYPES,
    multiple: Boolean(fieldConfig.multiple),
    max: fieldConfig.max,
  }),
  ...(fieldConfig.type === "combobox" && {
    multiple: Boolean(fieldConfig.multiple),
    max: fieldConfig.max,
  }),
  ...(fieldConfig.type === "url" && {
    linkPolicy: prepareLinkPolicy(
      fieldConfig.linkPolicy,
      fieldDefaults.linkPolicy,
      `${path}: field "${column.name}"`
    ),
  }),
  ...(fieldConfig.type === "richtext" && {
    features: prepareRichTextFeatures(
      fieldConfig.features,
      {
        defaultFeatures: DEFAULT_FEATURES,
        rootFeatures: fieldDefaults.richTextFeatures,
      },
      fieldDefaults.richTextFeatures,
      `${path}: field "${column.name}"`
    ),
  }),
})
