import { buildConfigError } from "../../config"
import { describeInputJsonSchema } from "./utils/describe-input-json-schema"
import { isZodSchema } from "./utils/is-zod-schema"
import type { RegistryField } from "../admin-shared/types/field"
import type { ValidationKey } from "../admin-shared/types/field-schemas"
import { listSchemaTypes } from "./utils/list-schema-types"
import { findSchemaValueType } from "./utils/find-schema-value-type"

/**
 * Checks one of a field's schemas: a Zod schema describing values of the type the plugin hands it. So
 * `z.number()` on a text column is an error of the config, and not of the first save.
 *
 * @param field - The field.
 * @param key - The config's key the schema sits under.
 * @param schema - The schema, as the config gives it.
 * @param path - Where the config sits, for error messages.
 * @throws When the schema does not fit the field.
 */
export const validateFieldSchema = (
  field: RegistryField,
  key: ValidationKey,
  schema: unknown,
  path: string
): void => {
  if (schema === undefined) {
    return
  }

  const where = `${path}: "${field.name}"`

  if (!isZodSchema(schema)) {
    throw buildConfigError(`${where} has a "${key}" that is not a Zod schema`)
  }

  const allowedTypes = listSchemaTypes(field)
  const schemaType = findSchemaValueType(describeInputJsonSchema(schema))

  if (typeof schemaType !== "string" || !allowedTypes.includes(schemaType)) {
    const article = /^[aeiou]/.test(allowedTypes[0]) ? "an" : "a"

    throw buildConfigError(
      `${where} is a ${field.kind} field, so its "${key}" must describe ${article} ${allowedTypes[0]}`
    )
  }
}
