import type { DmlModel } from "../../../config/types/content-type"
import type {
  RelationType,
  ModelRelation,
} from "../../../model/types/model-description"
import { validateDmlModel } from "../../../model/validate-dml-model"
import { describeModel } from "../../../model/describe-model"
import { buildConfigError } from "../../../config/build-config-error"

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
