import {
  type TableColumn,
  type ClientText,
  prepareConfigText,
} from "../../config"

/**
 * Prepares a column's label, when it has one.
 *
 * @param column - The column, as the config gave it.
 * @param translationNs - The config's `admin.translationNs`, which the label's `t` takes.
 * @param place - Where the column sits, for error messages.
 * @returns The column, its label prepared.
 */
export const prepareColumnLabel = (
  column: TableColumn,
  translationNs: string | undefined,
  place: string
): TableColumn<ClientText> =>
  column.label === undefined
    ? (column as TableColumn<ClientText>)
    : {
        ...column,
        label: prepareConfigText(column.label, translationNs, place),
      }
