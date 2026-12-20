import { type DmlModel, buildConfigError } from "../../../config"
import {
  type RelationType,
  type ModelRelation,
  validateDmlModel,
  describeModel,
} from "../../../model"

/**
 * Finds the relation a model reaches the area model by.
 *
 * @param model - The config's `model`.
 * @param name - The relation's fixed name.
 * @param type - The relation's kind.
 * @param path - Where the config sits, for error messages.
 * @returns The relation.
 * @throws When the model is not a DML model or lacks the relation.
 */
export const findAreaRelation = (
  model: DmlModel,
  name: string,
  type: RelationType,
  path: string
): ModelRelation => {
  validateDmlModel(model, path)

  const relation = describeModel(model).relations.find(
    (candidate) => candidate.name === name && candidate.type === type
  )

  if (!relation) {
    throw buildConfigError(
      `${path}: needs a "${name}" ${type} to the area model`
    )
  }

  return relation
}
