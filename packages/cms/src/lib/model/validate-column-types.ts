import { buildConfigError } from "../config"
import type { ModelDescription } from "./admin-shared/types/model-description"

/**
 * Checks that a model has each of the columns the plugin writes, with its DML type.
 *
 * @param description - The description of the model of a collection, a block or the area model.
 * @param columnTypes - The columns, with the DML type each must have.
 * @param path - Where the config sits, for error messages.
 * @throws At the first column missing or of another type.
 */
export const validateColumnTypes = (
  description: ModelDescription,
  columnTypes: Record<string, string>,
  path: string
): void => {
  for (const [name, dataType] of Object.entries(columnTypes)) {
    const column = description.columns.find(
      (candidate) => candidate.name === name
    )

    if (column?.dataType !== dataType) {
      throw buildConfigError(`${path}: needs a "${name}" ${dataType} column`)
    }
  }
}
