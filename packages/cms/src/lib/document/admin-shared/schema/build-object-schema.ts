import type { z as zod } from "@medusajs/framework/zod"
import type { FieldRules, ObjectSchema, Zod } from "../types/document-schema"
import type { AnyField } from "../../../field/admin-shared"
import { addFieldRules } from "./add-field-rules"
import { addModelRules } from "./add-model-rules"

/**
 * Builds the schema of a document or of a block from its shape: an unknown key is refused, then each field has
 * its own check, and the model's rules run last.
 *
 * @param z - The Zod instance of the caller.
 * @param shape - The schema of each key.
 * @param fields - The model's fields.
 * @param rules - How the fields are checked.
 * @returns The schema.
 */
export const buildObjectSchema = (
  z: Zod,
  shape: zod.ZodRawShape,
  fields: AnyField[],
  rules: FieldRules
): ObjectSchema => {
  const schema = addFieldRules(z, z.strictObject(shape), fields, rules)

  return addModelRules(z, schema, fields, rules)
}
