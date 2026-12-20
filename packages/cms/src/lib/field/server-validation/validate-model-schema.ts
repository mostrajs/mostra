import { z } from "@medusajs/framework/zod"
import { buildConfigError } from "../../config"
import { isZodSchema } from "./utils/is-zod-schema"
import type { RegistryField } from "../admin-shared/types/field"
import type { ValidationKey } from "../admin-shared/types/field-schemas"

/**
 * Checks one of a model's rules: a `z.object()` whose keys are fields of the model. So a typo in a key is an
 * error of the config, and not a rule that never sees its value. The object comes without a transform or a
 * preprocess around it, as its fields could not be read then.
 *
 * @param fields - The model's fields.
 * @param key - The config's key the rule sits under.
 * @param schema - The rule, as the config gives it.
 * @param path - Where the config sits, for error messages.
 * @throws When the rule is not a `z.object()`, or names a key that is no field of the model.
 */
export const validateModelSchema = (
  fields: RegistryField[],
  key: ValidationKey,
  schema: unknown,
  path: string
): void => {
  if (schema === undefined) {
    return
  }

  if (!isZodSchema(schema)) {
    throw buildConfigError(`${path}: "${key}" is not a Zod schema`)
  }

  if (!(schema instanceof z.ZodObject)) {
    throw buildConfigError(
      `${path}: "${key}" must be a z.object() of the model's fields, without a transform or a preprocess around it`
    )
  }

  const unknownKey = Object.keys(schema.shape).find(
    (name) => !fields.some((field) => field.name === name)
  )

  if (unknownKey !== undefined) {
    throw buildConfigError(
      `${path}: "${key}" names "${unknownKey}", which is no field of the model`
    )
  }
}
