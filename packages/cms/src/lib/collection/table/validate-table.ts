import type { TableConfig, CollectionConfig } from "../../config"
import { validateColumnList } from "./validate-column-list"
import { validateSortAndPageSize } from "./validate-sort-and-page-size"
import { validateTableFilters } from "./validate-table-filters"

/**
 * Checks a documents table of a collection: its columns name fields that are scalar columns of the
 * model and no `richtext`, or system columns, each once, its first order and page size fit it, and its
 * filters name fields an editor filters by.
 *
 * @param table - The table: the collection's `admin.table`, or a `table` entry's.
 * @param scalarColumns - The model's scalar columns.
 * @param config - The collection's config, with its fields.
 * @param place - Where the config sits, for error messages.
 * @param where - The table's place in it.
 * @throws At the first part of the table that does not fit.
 */
export const validateTable = (
  table: TableConfig,
  scalarColumns: string[],
  config: CollectionConfig,
  place: string,
  where: string
): void => {
  validateColumnList(table, scalarColumns, config, place, where)
  validateSortAndPageSize(table, place, where)
  validateTableFilters(table, config, place, where)
}
