import type { ClientText, TableConfig } from "../../config"
import { prepareColumnLabel } from "./prepare-column-label"

/**
 * Prepares the labels of a table's columns, which `validateTable` has checked.
 *
 * @param table - The table: a collection's `admin.table`, or a `table` entry's.
 * @param translationNs - The config's `admin.translationNs`, which a label's `t` takes.
 * @param place - The table's place, for error messages: `collection "page": admin "table"`.
 * @returns The table, its labels prepared.
 */
export const prepareTableLabels = (
  table: TableConfig,
  translationNs: string | undefined,
  place: string
): TableConfig<ClientText> => ({
  ...table,
  columns: table.columns.map((column, index) =>
    prepareColumnLabel(
      column,
      translationNs,
      `${place} column [${index}] label`
    )
  ),
})
