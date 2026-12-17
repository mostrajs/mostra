import type { TableColumn } from "../../../config/types/table"
import { SORTABLE_SYSTEM_COLUMNS } from "../../constants/document-columns"

/**
 * Tells whether a column of a table sorts: a field column unless turned off, or a system column the
 * list orders by.
 *
 * @param column - The column.
 * @returns Whether the table sorts by it.
 */
export const isSortableColumn = (column: TableColumn): boolean =>
  "field" in column
    ? column.sortable !== false
    : SORTABLE_SYSTEM_COLUMNS.includes(column.system)
