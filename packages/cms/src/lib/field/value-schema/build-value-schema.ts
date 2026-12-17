import type { z as zod } from "@medusajs/framework/zod"
import { DEFAULT_FEATURES } from "../../../shared/rich-text/features/constants/default-features"
import { validateDocument } from "../../../shared/rich-text/validate/validate-document"
import { buildTextSchema } from "../../../shared/sanitize/build-text-schema"
import { DEFAULT_LINK_POLICY } from "../../../shared/sanitize/constants/link-policy"
import { validateUrl } from "../../../shared/sanitize/validate-url"
import { SLUG_FORMAT } from "../../../shared/slug/constants/slug-format"
import { buildListSchema } from "./utils/build-list-schema"
import { buildOptionSchema } from "../options/build-option-schema"
import type { AnyField } from "../types/field"

/**
 * Builds the schema of a field's value, before it is made optional.
 *
 * @param z - The Zod instance of the caller.
 * @param field - The field.
 * @returns The value's schema.
 */
export const buildValueSchema = (
  z: typeof zod,
  field: AnyField
): zod.ZodType => {
  switch (field.kind) {
    case "text":
      return buildTextSchema(z, { multiline: field.input === "textarea" })
    case "slug":
      return z
        .string()
        .regex(SLUG_FORMAT, "Use lowercase letters, digits and hyphens")
    case "number":
      return z.number()
    case "boolean":
      return z.boolean()
    case "date":
      return z.union([z.date(), z.iso.datetime({ offset: true })])
    case "select":
      return buildOptionSchema(z, field)
    case "combobox":
      return field.multiple
        ? buildListSchema(
            z,
            buildOptionSchema(z, field),
            field.max,
            `Choose at most ${field.max} options`
          )
        : buildOptionSchema(z, field)
    case "text_list":
      return z.array(buildTextSchema(z, { multiline: false }))
    case "media":
      return field.multiple
        ? buildListSchema(
            z,
            buildTextSchema(z, { multiline: false }),
            field.max,
            `Keep at most ${field.max} files`
          )
        : buildTextSchema(z, { multiline: false })
    case "url":
      return buildTextSchema(z, { multiline: false }).superRefine(
        (url, context) => {
          const result = validateUrl(
            url,
            field.linkPolicy ?? DEFAULT_LINK_POLICY
          )

          if (result !== true) {
            context.addIssue({ code: "custom", message: result })
          }
        }
      )
    case "relationship":
      // The Admin sends an emptied field as `null`. An empty id would reach the foreign key.
      return buildTextSchema(z, { multiline: false }).refine(
        (id) => id !== "",
        { message: "Send null for no document, not an empty id" }
      )
    case "richtext":
      return z.unknown().superRefine((document, context) => {
        const [error] = validateDocument(document, {
          features: field.features ?? DEFAULT_FEATURES,
        })

        if (error) {
          context.addIssue({ code: "custom", message: error.message })
        }
      })
  }
}
