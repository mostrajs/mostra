import type { CollectionConfig } from "../../config"
import { validateTableField } from "./validate-table-field"
import { validateTable } from "./validate-table"

/**
 * Checks what the collection's documents table shows: `useAsTitle` names a field that is a scalar
 * column of the model and no `richtext`, and `admin.table` passes `validateTable`.
 *
 * @param scalarColumns - The model's scalar columns.
 * @param config - The collection's config, whose `admin` names the columns.
 * @param path - Where the config sits, for error messages.
 * @throws At the first column that cannot be shown.
 */
export const validateTableColumns = (
  scalarColumns: string[],
  config: CollectionConfig,
  path: string
): void => {
  const admin = config.admin ?? {}

  if (admin.useAsTitle) {
    validateTableField(
      admin.useAsTitle,
      'admin "useAsTitle"',
      scalarColumns,
      config,
      path
    )
  }

  if (admin.table) {
    validateTable(admin.table, scalarColumns, config, path, 'admin "table"')
  }
}
