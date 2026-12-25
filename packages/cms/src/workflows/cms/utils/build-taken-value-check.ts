import type {
  ValidateCmsTakenValueOutput,
  TakenValues,
} from "../types/taken-values"
import { formatFreeValue } from "./format-free-value"

/**
 * Tells whether a live document holds a value of a unique column, and when one does, suggests the first
 * free `-<n>` form of it.
 *
 * @param takenValues - The values live documents hold, per unique column.
 * @param column - The unique column the value is meant for.
 * @param value - The value.
 * @returns Whether it is taken, with the suggestion when it is.
 */
export const buildTakenValueCheck = (
  takenValues: TakenValues,
  column: string,
  value: string
): ValidateCmsTakenValueOutput => {
  const columnTakenValues = takenValues[column] ?? []

  if (!columnTakenValues.includes(value)) {
    return { taken: false }
  }

  return { taken: true, suggestion: formatFreeValue(value, columnTakenValues) }
}
