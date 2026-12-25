import type { z as zod } from "@medusajs/framework/zod"
import { DEFAULT_FEATURES } from "../../../../shared/rich-text/features/constants/default-features"
import { validateDocument } from "../../../../shared/rich-text/validate/validate-document"
import { buildTextSchema } from "../../../../shared/sanitize/build-text-schema"
import { DEFAULT_LINK_POLICY } from "../../../../shared/sanitize/constants/link-policy"
import { validateUrl } from "../../../../shared/sanitize/validate-url"
import { SLUG_FORMAT } from "../../../../shared/slug/constants/slug-format"
import { buildListSchema } from "./build-list-schema"
import { buildRelationshipSchema } from "./build-relationship-schema"
import { buildOptionSchema } from "../options/build-option-schema"
import type { AnyField } from "../types/field"
import { FieldType } from "../../../config/admin-shared"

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
    case FieldType.TEXT:
      return buildTextSchema(z, { multiline: field.multiline })
    case FieldType.SLUG:
      return z
        .string()
        .regex(SLUG_FORMAT, "Use lowercase letters, digits and hyphens")
    case FieldType.NUMBER:
      return z.number()
    case FieldType.BOOLEAN:
      return z.boolean()
    case FieldType.DATE:
      return z.union([z.date(), z.iso.datetime({ offset: true })])
    case FieldType.SELECT:
      return buildOptionSchema(z, field)
    case FieldType.COMBOBOX:
      return field.multiple
        ? buildListSchema(
            z,
            buildOptionSchema(z, field),
            field.max,
            `Choose at most ${field.max} options`
          )
        : buildOptionSchema(z, field)
    case FieldType.TEXT_LIST:
      return z.array(buildTextSchema(z, { multiline: false }))
    case FieldType.MEDIA:
      return field.multiple
        ? buildListSchema(
            z,
            buildTextSchema(z, { multiline: false }),
            field.max,
            `Keep at most ${field.max} files`
          )
        : buildTextSchema(z, { multiline: false })
    case FieldType.URL:
      return buildTextSchema(z, { multiline: false }).superRefine(
        (url, context) => {
          const urlVerdict = validateUrl(
            url,
            field.linkPolicy ?? DEFAULT_LINK_POLICY
          )

          if (urlVerdict !== true) {
            context.addIssue({ code: "custom", message: urlVerdict })
          }
        }
      )
    case FieldType.RELATIONSHIP:
      return buildRelationshipSchema(z, field)
    case FieldType.RICHTEXT:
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
