import { buildConfigError } from "../../config/build-config-error"
import { validateColumnNames } from "../../model/validate-column-names"
import { validateColumnTypes } from "../../model/validate-column-types"
import { describeModel } from "../../model/describe-model"
import type { ModelDescription } from "../../model/types/model-description"
import { AREA_COLUMN_TYPES } from "../constants/area-columns"
import { PATH } from "../constants/config-path"
import type { DmlModel } from "../../config/types/content-type"
import type { RegistryAreaModel } from "../types/area-model"

/**
 * Checks the area model's `mostra_parent_id`, the block or row an area sits in: a nullable text column.
 *
 * @param description - The area model's description.
 * @throws When the column is missing, not text or not nullable.
 */
const validateParentColumn = (description: ModelDescription): void => {
  const parent = description.columns.find(
    ({ name }) => name === "mostra_parent_id"
  )

  if (parent?.dataType !== "text" || !parent.nullable) {
    throw buildConfigError(
      `${PATH}: needs a nullable "mostra_parent_id" text column`
    )
  }
}

/**
 * Describes the area model and checks the columns the plugin writes on it: the area's `mostra_name`, and
 * `mostra_parent_id`, the block or row an area sits in.
 *
 * Its relations to the collections and the block types are checked with each of them.
 *
 * @param model - The area model, as `findAreaModel` found it.
 * @returns The model's description, for the relation checks, and the area model the registry records.
 * @throws When a column the plugin writes is missing, or another name starts with its prefix.
 */
export const prepareAreaModel = (
  model: DmlModel
): { description: ModelDescription; area: RegistryAreaModel } => {
  const description = describeModel(model)

  validateColumnTypes(description, AREA_COLUMN_TYPES, PATH)
  validateParentColumn(description)
  validateColumnNames(
    description,
    [...Object.keys(AREA_COLUMN_TYPES), "mostra_parent_id"],
    PATH
  )

  return {
    description,
    area: { key: description.name, idPrefix: description.idPrefix ?? "" },
  }
}
