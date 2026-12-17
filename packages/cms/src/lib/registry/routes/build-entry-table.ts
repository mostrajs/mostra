import type { TableConfig } from "../../config/types/table"

/**
 * Builds the table of a list entry, its settings over the collection's table: each of `columns`,
 * `defaultSort`, `pageSize` and `filters` the entry gives in place of the table's.
 *
 * @param base - The shown collection's table.
 * @param settings - The entry's settings.
 * @returns The table.
 */
export const buildEntryTable = <TText>(
  base: TableConfig<TText>,
  { columns, defaultSort, pageSize, filters }: Partial<TableConfig<TText>>
): TableConfig<TText> => ({
  ...base,
  ...(columns !== undefined && { columns }),
  ...(defaultSort !== undefined && { defaultSort }),
  ...(pageSize !== undefined && { pageSize }),
  ...(filters !== undefined && { filters }),
})
