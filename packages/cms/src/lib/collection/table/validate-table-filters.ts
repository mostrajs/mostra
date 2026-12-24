import {
  buildConfigError,
  type TableConfig,
  type CollectionConfig,
} from "../../config"
import {
  TABLE_FILTER_FIELD_TYPES,
  TABLE_PARAMS,
} from "../constants/table-filters"

/**
 * Checks the fields a table lets an editor filter by: a list of `select` and `boolean` fields of the
 * collection, each once, none named after a parameter the table keeps in the URL.
 *
 * @param table - The table: the collection's `admin.table`, or a `table` entry's.
 * @param config - The collection's config, with its fields.
 * @param place - Where the config sits, for error messages.
 * @param where - The table's place in it.
 * @throws At the first filter that is no such field, or repeats.
 */
export const validateTableFilters = (
  table: TableConfig,
  config: CollectionConfig,
  place: string,
  where: string
): void => {
  if (table.filters === undefined) {
    return
  }

  // A JS config can give anything here, which the types do not allow.
  if (!Array.isArray(table.filters)) {
    throw buildConfigError(`${place}: ${where} filters needs a list of fields`)
  }

  table.filters.forEach((name, index) => {
    const filterPlace = `${place}: ${where} filter [${index}]`
    const fieldConfig = config.fields?.[name]

    if (!fieldConfig || !TABLE_FILTER_FIELD_TYPES.includes(fieldConfig.type)) {
      throw buildConfigError(
        `${filterPlace} "${String(name)}" is no select or boolean field, which an editor filters by`
      )
    }

    if (TABLE_PARAMS.includes(name)) {
      throw buildConfigError(
        `${filterPlace} "${name}" shares its name with a parameter of the table, ${TABLE_PARAMS.join(", ")}`
      )
    }

    if (table.filters!.indexOf(name) !== index) {
      throw buildConfigError(`${place}: ${where} filters "${name}" twice`)
    }
  })
}
