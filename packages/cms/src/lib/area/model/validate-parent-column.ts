import type { ModelDescription } from "../../model/types/model-description"
import { buildConfigError } from "../../config/build-config-error"
import { AREA_PATH } from "../constants/config-path"

/**
 * Checks the area model's `mostra_parent_id`, the block or row an area sits in: a nullable text column.
 *
 * @param description - The area model's description.
 * @throws When the column is missing, not text or not nullable.
 */
export const validateParentColumn = (description: ModelDescription): void => {
  const parent = description.columns.find(
    ({ name }) => name === "mostra_parent_id"
  )

  if (parent?.dataType !== "text" || !parent.nullable) {
    throw buildConfigError(
      `${AREA_PATH}: needs a nullable "mostra_parent_id" text column`
    )
  }
}
