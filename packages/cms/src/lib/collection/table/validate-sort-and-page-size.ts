import {
  type TableConfig,
  buildConfigError,
  isPositiveWholeNumber,
} from "../../config"
import { describeColumn } from "./utils/describe-column"
import { isSortableColumn } from "./utils/is-sortable-column"
import { TABLE_PAGE_SIZE_MAX } from "../constants/table"

/**
 * Checks a table's first order and page size: a sortable column of the table, ascending or descending,
 * and a whole number of documents from 1 to 100.
 *
 * @param table - The table, its columns checked.
 * @param place - Where the config sits, for error messages.
 * @param where - The table's place in it: `admin "table"`, or a `table` entry's.
 * @throws When either does not fit.
 */
export const validateSortAndPageSize = (
  table: TableConfig,
  place: string,
  where: string
): void => {
  const { defaultSort, pageSize } = table

  if (defaultSort) {
    const column = table.columns.find(
      (candidate) => describeColumn(candidate) === defaultSort.column
    )

    if (!column || !isSortableColumn(column)) {
      throw buildConfigError(
        `${place}: ${where} defaultSort "${defaultSort.column}" is no sortable column of the table`
      )
    }

    if (!["asc", "desc"].includes(defaultSort.direction)) {
      throw buildConfigError(
        `${place}: ${where} defaultSort needs a direction of asc or desc`
      )
    }
  }

  if (
    pageSize !== undefined &&
    !isPositiveWholeNumber(pageSize, TABLE_PAGE_SIZE_MAX)
  ) {
    throw buildConfigError(
      `${place}: ${where} pageSize needs a whole number from 1 to ${TABLE_PAGE_SIZE_MAX}`
    )
  }
}
