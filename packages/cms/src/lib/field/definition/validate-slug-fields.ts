import {
  buildConfigError,
  type ContentTypeConfig,
  FieldType,
} from "../../config"
import type { ModelDescription } from "../../model"

/**
 * Checks that every slug field and its source are text columns, its source not a `url` field, and that its
 * `serverTransform` is a function.
 *
 * @param model - The model the fields belong to.
 * @param config - Its config, whose `fields` hold the slug fields.
 * @param path - Where the config sits, for error messages.
 * @throws At the first slug field that does not fit.
 */
export const validateSlugFields = (
  model: ModelDescription,
  config: Pick<ContentTypeConfig, "fields">,
  path: string
): void => {
  /**
   * Tells whether the model has a text column of a name.
   *
   * @param name - The column's name.
   * @returns Whether it is a text column.
   */
  const isTextColumn = (name: string) =>
    model.columns.some(
      (column) => column.name === name && column.dataType === "text"
    )

  for (const [name, fieldConfig] of Object.entries(config.fields ?? {})) {
    if (fieldConfig.type !== FieldType.SLUG) {
      continue
    }

    if (!isTextColumn(name)) {
      throw buildConfigError(`${path}: slug "${name}" needs a text column`)
    }

    if (!isTextColumn(fieldConfig.from)) {
      throw buildConfigError(
        `${path}: slug "${name}" is built from "${fieldConfig.from}", which is not a text column`
      )
    }

    if (config.fields?.[fieldConfig.from]?.type === FieldType.URL) {
      throw buildConfigError(
        `${path}: slug "${name}" is built from "${fieldConfig.from}", a url field, whose links make no slug`
      )
    }

    if (config.fields?.[fieldConfig.from]?.type === FieldType.RICHTEXT) {
      throw buildConfigError(
        `${path}: slug "${name}" is built from "${fieldConfig.from}", a richtext field, whose document makes no slug`
      )
    }

    if (
      fieldConfig.serverTransform !== undefined &&
      typeof fieldConfig.serverTransform !== "function"
    ) {
      throw buildConfigError(
        `${path}: slug "${name}" has a "serverTransform" that is not a function`
      )
    }
  }
}
