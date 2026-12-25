import { buildConfigError } from "../../config"
import { MEDIA_REFERENCES, isMimeTypeList } from "../../media-provider"
import type { ModelColumn } from "../../model"
import { validateMultipleValues } from "./validate-multiple-values"
import type { MediaFieldConfig } from "../types/field-config"

/**
 * Checks a media field: a known `stores`, its `admin.mimeTypes` a list of MIME types when given, no
 * `accept`, which `admin.mimeTypes` replaced, and one file on a text column or several on an array column.
 *
 * @param column - The field's column.
 * @param fieldConfig - The field's config.
 * @param name - The field's name.
 * @param path - Where the config sits, for error messages.
 * @throws At the first setting that does not fit.
 */
export const validateMediaField = (
  column: ModelColumn,
  fieldConfig: MediaFieldConfig,
  name: string,
  path: string
): void => {
  if (!MEDIA_REFERENCES.includes(fieldConfig.stores)) {
    throw buildConfigError(
      `${path}: media "${name}" needs stores: "id" or "url"`
    )
  }

  // The types refuse it; a config written in JavaScript can still give it.
  if ("accept" in fieldConfig) {
    throw buildConfigError(
      `${path}: media "${name}" takes no "accept": its picker's types are admin.mimeTypes`
    )
  }

  const mimeTypes = fieldConfig.admin?.mimeTypes

  if (mimeTypes !== undefined && !isMimeTypeList(mimeTypes)) {
    throw buildConfigError(
      `${path}: media "${name}" takes admin.mimeTypes as a list of MIME types, such as "image/png" or "image/*"`
    )
  }

  validateMultipleValues(column, fieldConfig, name, path, {
    one: "file",
    several: "files",
    singleValueColumn: "a text column",
  })
}
