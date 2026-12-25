import type { TableConfig } from "../../config"

/**
 * Builds the table of a list entry, its settings over the collection's table: each of `columns`,
 * `defaultSort`, `pageSize` and `filters` the entry gives in place of the table's.
 *
 * @param collectionTable - The shown collection's table.
 * @param settings - The entry's settings.
 * @returns The table.
 */
export const buildEntryTable = <TText>(
  collectionTable: TableConfig<TText>,
  { columns, defaultSort, pageSize, filters }: Partial<TableConfig<TText>>
): TableConfig<TText> => ({
  ...collectionTable,
  ...(columns !== undefined && { columns }),
  ...(defaultSort !== undefined && { defaultSort }),
  ...(pageSize !== undefined && { pageSize }),
  ...(filters !== undefined && { filters }),
})
