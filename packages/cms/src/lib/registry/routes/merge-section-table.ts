import type { TableConfig } from "../../config/types/table"

/**
 * Puts a list entry's settings over a table: each of `columns`, `defaultSort`, `pageSize` and
 * `filters` the entry gives in place of the table's.
 *
 * @param base - The shown collection's table.
 * @param settings - The entry's settings.
 * @returns The table.
 */
export const mergeSectionTable = <TText>(
  base: TableConfig<TText>,
  { columns, defaultSort, pageSize, filters }: Partial<TableConfig<TText>>
): TableConfig<TText> => ({
  ...base,
  ...(columns !== undefined && { columns }),
  ...(defaultSort !== undefined && { defaultSort }),
  ...(pageSize !== undefined && { pageSize }),
  ...(filters !== undefined && { filters }),
})
