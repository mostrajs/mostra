import {
  prepareConfigText,
  type FieldConfig,
  type FieldDefaults,
  FieldType,
} from "../../config"
import type { MediaReference } from "../../media-provider"
import type { ModelColumn } from "../../model"
import { FIELD_TYPES } from "../constants/field-types"
import { prepareLinkPolicy } from "../link-policy/prepare-link-policy"
import { prepareFieldEditor } from "../rich-text/prepare-field-editor"
import type { RegistryField } from "../admin-shared/types/field"
import { DEFAULT_MEDIA_MIME_TYPES } from "../constants/media-field"
import { prepareFieldOptions } from "./prepare-field-options"
import { TransformSource } from "../admin-shared/constants/transform-source"

/**
 * Describes a column as a field, its texts prepared.
 *
 * @param column - The column.
 * @param fieldConfig - The field's config.
 * @param fieldDefaults - What the config gives every field.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @returns The field.
 * @throws At a `url` field whose `linkPolicy` cannot be used, or a `richtext` field whose editor
 * is missing or cannot.
 */
export const prepareField = (
  column: ModelColumn,
  fieldConfig: FieldConfig,
  fieldDefaults: FieldDefaults,
  translationNs: string | undefined,
  path: string
): RegistryField => {
  const field: RegistryField = {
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
    multiline: fieldConfig.type === FieldType.TEXTAREA,
    ...((fieldConfig.type === FieldType.TEXT ||
      fieldConfig.type === FieldType.TEXTAREA) && {
      recommendedLength: fieldConfig.admin?.recommendedLength,
      placeholderFrom: fieldConfig.admin?.placeholderFrom,
    }),
    options:
      fieldConfig.type === FieldType.SELECT ||
      fieldConfig.type === FieldType.COMBOBOX
        ? prepareFieldOptions(
            fieldConfig.options,
            translationNs,
            `${path}: field "${column.name}"`
          )
        : fieldConfig.type === FieldType.RELATIONSHIP
          ? fieldConfig.options
          : undefined,
    ...((fieldConfig.type === FieldType.SELECT ||
      fieldConfig.type === FieldType.COMBOBOX) && {
      clearable: fieldConfig.admin?.clearable ?? column.nullable,
    }),
    ...(fieldConfig.type === FieldType.RELATIONSHIP && {
      relationTo: fieldConfig.relationTo,
      // A `manyToMany`'s key of ids is the one array column a relationship takes.
      multiple: column.dataType === "array",
    }),
    from: fieldConfig.type === FieldType.SLUG ? fieldConfig.from : undefined,
    transformSource:
      fieldConfig.type === FieldType.SLUG
        ? fieldConfig.serverTransform
          ? TransformSource.CUSTOM
          : TransformSource.DEFAULT
        : undefined,
    lockOnEdit:
      fieldConfig.type === FieldType.SLUG
        ? fieldConfig.admin?.lockOnEdit !== false
        : undefined,
    ...(fieldConfig.type === FieldType.MEDIA && {
      stores: fieldConfig.stores as MediaReference,
      mimeTypes: fieldConfig.admin?.mimeTypes ?? DEFAULT_MEDIA_MIME_TYPES,
      multiple: Boolean(fieldConfig.multiple),
      max: fieldConfig.max,
    }),
    ...(fieldConfig.type === FieldType.COMBOBOX && {
      multiple: Boolean(fieldConfig.multiple),
      max: fieldConfig.max,
    }),
    ...(fieldConfig.type === FieldType.URL && {
      linkPolicy: prepareLinkPolicy(
        fieldConfig.linkPolicy,
        fieldDefaults.linkPolicy,
        `${path}: field "${column.name}"`
      ),
    }),
  }

  if (fieldConfig.type === FieldType.RICHTEXT) {
    const editor = prepareFieldEditor(
      fieldConfig.editor,
      fieldDefaults.richTextEditor,
      `${path}: field "${column.name}"`
    )

    field.editor = editor.name
    field.editorSettings = editor.settings
    field.format = editor.format
  }

  return field
}
