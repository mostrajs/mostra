import {
  type TableConfig,
  type CollectionConfig,
  buildConfigError,
} from "../../config"
import { validateTableField } from "./validate-table-field"
import { TABLE_SYSTEM_COLUMNS } from "../constants/document-columns"
import { describeColumn } from "./utils/describe-column"

/**
 * Checks the columns of a table: a list of field or system columns, each once.
 *
 * @param table - The table, as the config gave it.
 * @param scalarColumns - The model's scalar columns.
 * @param config - The collection's config.
 * @param place - Where the config sits, for error messages.
 * @param where - The table's place in it: `admin "table"`, or a `table` entry's.
 * @throws At the first column that is not one, cannot be shown, or repeats.
 */
export const validateColumnList = (
  table: TableConfig,
  scalarColumns: string[],
  config: CollectionConfig,
  place: string,
  where: string
): void => {
  // A JS config can give anything here, which the types do not allow.
  if (!Array.isArray(table.columns) || !table.columns.length) {
    throw buildConfigError(`${place}: ${where} needs a list of columns`)
  }

  const shownColumnNames: string[] = []

  table.columns.forEach((column, index) => {
    const columnPlace = `${where} column [${index}]`
    const { field, system } = (column ?? {}) as Record<string, unknown>

    if (typeof field === "string") {
      validateTableField(
        field,
        `${columnPlace} "field"`,
        scalarColumns,
        config,
        place
      )
    } else if (
      typeof system !== "string" ||
      !TABLE_SYSTEM_COLUMNS.includes(system)
    ) {
      throw buildConfigError(
        `${place}: ${columnPlace} needs a "field" or a "system" of ${TABLE_SYSTEM_COLUMNS.join(", ")}`
      )
    }

    const name = describeColumn(column)

    if (shownColumnNames.includes(name)) {
      throw buildConfigError(
        `${place}: ${where} shows "${name}" more than once`
      )
    }

    shownColumnNames.push(name)
  })
}
