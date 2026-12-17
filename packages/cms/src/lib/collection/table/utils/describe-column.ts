import type { TableColumn } from "../../../config/types/table"

/**
 * Names a column by what it shows: its field, or its system column.
 *
 * @param column - The column.
 * @returns The field's or the system column's name.
 */
export const describeColumn = (column: TableColumn): string =>
  "field" in column ? column.field : column.system
