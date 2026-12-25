import type { InputJsonSchema } from "./describe-input-json-schema"

/**
 * Finds the value type a schema's JSON Schema describes. A schema that lets an empty value through, as
 * `.nullish()` makes one, describes its type beside `null`: as a list of types for a plain one,
 * `["string", "null"]`, or in `anyOf` for one with constraints.
 *
 * @param jsonSchema - The schema's JSON Schema, from `describeInputJsonSchema`.
 * @returns The type, or `undefined` when the schema has none JSON Schema can describe.
 */
export const findSchemaValueType = (
  jsonSchema: InputJsonSchema | undefined
): unknown => {
  if (!jsonSchema) {
    return undefined
  }

  const types = jsonSchema.anyOf
    ? jsonSchema.anyOf.map(({ type }) => type)
    : [jsonSchema.type].flat()
  const valueTypes = types.filter((type) => type !== "null")

  return valueTypes.length === 1 ? valueTypes[0] : undefined
}
