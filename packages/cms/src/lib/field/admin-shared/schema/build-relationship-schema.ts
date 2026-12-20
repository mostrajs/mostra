import type { z as zod } from "@medusajs/framework/zod"
import { buildTextSchema } from "../../../../shared/sanitize/build-text-schema"
import type { AnyField } from "../types/field"

/**
 * Builds the schema of a relationship's value: one document's id, or for a `manyToMany` a list of ids,
 * each once. An id is a single line and never empty: the Admin sends an emptied field as `null`, an empty
 * id would reach the foreign key, and `[]` clears a list.
 *
 * @param z - The Zod instance of the caller.
 * @param field - The relationship.
 * @returns The value's schema.
 */
export const buildRelationshipSchema = (
  z: typeof zod,
  field: AnyField
): zod.ZodType => {
  const id = buildTextSchema(z, { multiline: false })

  if (!field.multiple) {
    return id.refine((value) => value !== "", {
      message: "Send null for no document, not an empty id",
    })
  }

  const listedId = id.refine((value) => value !== "", {
    message: "Remove the empty id from the list",
  })

  return z.array(listedId).refine((ids) => new Set(ids).size === ids.length, {
    message: "Choose each document once",
  })
}
