import type { TableConfig } from "../../config/types/table"
import type { CollectionConfig } from "../../config/types/collection"
import { buildConfigError } from "../../config/build-config-error"
import { validateTableField } from "./validate-table-field"
import { DOCUMENT_SYSTEM_COLUMNS } from "../constants/document-columns"
import { describeColumn } from "./utils/describe-column"

/**
 * Checks the columns of a table: a list of field or system columns, each once.
 *
 * @param table - The table, as the config gave it.
 * @param columns - The model's scalar columns.
 * @param config - The collection's config.
 * @param path - Where the config sits, for error messages.
 * @param where - The table's place in it: `admin "table"`, or a `table` entry's.
 * @throws At the first column that is not one, cannot be shown, or repeats.
 */
export const validateColumnList = (
  table: TableConfig,
  columns: string[],
  config: CollectionConfig,
  path: string,
  where: string
): void => {
  // A JS config can give anything here, which the types do not allow.
  if (!Array.isArray(table.columns) || !table.columns.length) {
    throw buildConfigError(`${path}: ${where} needs a list of columns`)
  }

  const shown: string[] = []

  table.columns.forEach((column, index) => {
    const at = `${where} column [${index}]`
    const { field, system } = (column ?? {}) as Record<string, unknown>

    if (typeof field === "string") {
      validateTableField(field, `${at} "field"`, columns, config, path)
    } else if (
      typeof system !== "string" ||
      !DOCUMENT_SYSTEM_COLUMNS.includes(system)
    ) {
      throw buildConfigError(
        `${path}: ${at} needs a "field" or a "system" of ${DOCUMENT_SYSTEM_COLUMNS.join(", ")}`
      )
    }

    const name = describeColumn(column)

    if (shown.includes(name)) {
      throw buildConfigError(`${path}: ${where} shows "${name}" more than once`)
    }

    shown.push(name)
  })
}
