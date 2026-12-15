import type { InputJsonSchema } from "./describe-input-json-schema"

/**
 * Tells whether a schema, read as JSON Schema, takes `null`. A schema that names no type, as `z.any()`
 * and `z.unknown()` do, takes every value.
 *
 * @param json - The schema's JSON Schema.
 * @returns Whether `null` fits its type; a refinement, which JSON Schema leaves out, is not seen.
 */
export const hasNullInput = (json: InputJsonSchema): boolean => {
  const options = json.anyOf ?? json.oneOf

  if (options) {
    return options.some(hasNullInput)
  }

  if (json.allOf) {
    return json.allOf.every(hasNullInput)
  }

  if ("const" in json) {
    return json.const === null
  }

  if (json.enum) {
    return json.enum.includes(null)
  }

  return json.type === undefined || [json.type].flat().includes("null")
}
