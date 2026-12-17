import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks that a singleton edited in more than one place has no field its column requires. The first save
 * writes the document's row, so a save from any other place would fail without that field.
 *
 * @param requiredColumns - The singleton's fields whose column the model requires.
 * @param places - The places it is edited in, from `listEditPlaces`.
 * @param path - Where the config sits, for error messages.
 * @throws At the first such field, when there is more than one place.
 */
export const validateFirstSaveColumns = (
  requiredColumns: string[],
  places: string[][],
  path: string
): void => {
  if (places.length > 1 && requiredColumns.length) {
    throw buildConfigError(
      `${path}: "${requiredColumns[0]}" is required by its column, which blocks the first save of every other section. Make the column nullable and keep the field's "serverValidation"`
    )
  }
}
