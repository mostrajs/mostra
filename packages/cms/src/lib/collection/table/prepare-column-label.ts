import type { TableColumn } from "../../config/types/table"
import type { ClientText } from "../../config/types/text"
import { prepareConfigText } from "../../config/prepare-config-text"

/**
 * Prepares a column's label, when it has one.
 *
 * @param column - The column, as the config gave it.
 * @param translationNs - The config's `admin.translationNs`, which the label's `t` takes.
 * @param where - Where the column sits, for error messages.
 * @returns The column, its label prepared.
 */
export const prepareColumnLabel = (
  column: TableColumn,
  translationNs: string | undefined,
  where: string
): TableColumn<ClientText> =>
  column.label === undefined
    ? (column as TableColumn<ClientText>)
    : {
        ...column,
        label: prepareConfigText(column.label, translationNs, where),
      }
