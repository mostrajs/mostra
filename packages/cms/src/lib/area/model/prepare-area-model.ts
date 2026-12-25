import {
  validateColumnNames,
  validateColumnTypes,
  describeModel,
  type ModelDescription,
} from "../../model"
import { AREA_COLUMN_TYPES } from "../constants/area-column-types"
import { AREA_PATH } from "../constants/config-path"
import type { DmlModel } from "../../config"
import type { RegistryAreaModel } from "../admin-shared/types/area-model"
import { validateParentColumn } from "./validate-parent-column"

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
): { description: ModelDescription; areaModel: RegistryAreaModel } => {
  const description = describeModel(model)

  validateColumnTypes(description, AREA_COLUMN_TYPES, AREA_PATH)
  validateParentColumn(description)
  validateColumnNames(
    description,
    [...Object.keys(AREA_COLUMN_TYPES), "mostra_parent_id"],
    AREA_PATH
  )

  return {
    description,
    areaModel: { key: description.name, idPrefix: description.idPrefix ?? "" },
  }
}
