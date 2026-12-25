import type { Zod } from "../types/document-schema"
import { type AnyField, buildValueSchema } from "../../../field/admin-shared"
import type { z as zod } from "@medusajs/framework/zod"
import { isChecked } from "./utils/is-checked"

/**
 * Builds the shape of an object's fields, each optional and nullable. A field that is not checked takes
 * any value.
 *
 * @param z - The Zod instance of the caller.
 * @param fields - The editable fields.
 * @param checkedNames - The fields to check, or `undefined` for every field.
 * @returns The shape, by field name.
 */
export const buildFieldShape = (
  z: Zod,
  fields: AnyField[],
  checkedNames?: string[]
): zod.ZodRawShape =>
  Object.fromEntries(
    fields.map((field) => [
      field.name,
      isChecked(checkedNames, field.name)
        ? buildValueSchema(z, field).nullable().optional()
        : z.unknown().optional(),
    ])
  )
