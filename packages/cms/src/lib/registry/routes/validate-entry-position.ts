import { ColumnPosition } from "../../../shared/layout/constants/column-position"
import { buildConfigError } from "../../config"

/**
 * Checks a list entry's column: `main` or `side`.
 *
 * @param position - The column, its default filled in.
 * @param where - The entry's place, for error messages.
 * @throws When the column is neither `main` nor `side`.
 */
export const validateEntryPosition = (
  position: string,
  where: string
): void => {
  const isKnownPosition =
    Object.values<string>(ColumnPosition).includes(position)

  if (!isKnownPosition) {
    throw buildConfigError(`${where} "position" must be main or side`)
  }
}
