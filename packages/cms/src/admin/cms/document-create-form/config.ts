import { z } from "zod"
import type { ClientCollection } from "../../../lib/collection/admin-shared"
import {
  buildDocumentSchema,
  DocumentSchemaMode,
} from "../../../lib/document/admin-shared"
import { buildFieldDefaults } from "../common/field/utils/build-field-defaults"
import { normalizeEmptyValue } from "../common/field/utils/normalize-empty-value"
import type { DocumentFormValues } from "../common/types/document-form"
import type { Field } from "../../../lib/field/admin-shared"
import { collectLayoutNames } from "../../components/manager-form-fields/layout/utils/collect-layout-names"
import { pruneLayoutToShown } from "../../components/manager-form-fields/layout/utils/prune-layout-to-shown"

/**
 * Picks the fields the create form shows: the editable ones required always or at publish, and the other
 * fields of each component node that edits one of them, as the layout pruned to the required fields keeps
 * such a node whole.
 *
 * @param collection - The collection the document belongs to.
 * @returns The fields, in the model's order.
 */
export const getCreateFields = (collection: ClientCollection): Field[] => {
  const isRequired = (name: string) =>
    collection.fields.some((field) => field.name === name && field.required)
  const laidOut = new Set(
    collection.admin.sections.flatMap((section) =>
      collectLayoutNames(pruneLayoutToShown(section.fields, isRequired))
    )
  )

  return collection.fields.filter(
    (field) => field.required || laidOut.has(field.name)
  )
}

/**
 * Gives each field the value its input starts from: its default, or the input's empty value.
 *
 * @param fields - The form's fields.
 * @returns The form's default values.
 */
export const buildCreateDefaults = (fields: Field[]): DocumentFormValues => ({
  document: buildFieldDefaults(fields),
})

/**
 * Turns every input left empty into `null`, so the server does not give the field its default.
 *
 * @param document - The form's values.
 * @returns The values, each empty one as `null`.
 */
const normalizeEmptyValues = (document: unknown): unknown =>
  Object.fromEntries(
    Object.entries(document as Record<string, unknown>).map(([name, value]) => [
      name,
      normalizeEmptyValue(value),
    ])
  )

/**
 * Builds the form's schema from the collection's `shape` schema, the one the server checks. The values
 * have every field the form shows, an empty one as `null`. The form shows every required field, so a field
 * it does not show passes, and the server gives it its default.
 *
 * @param collection - The collection the document belongs to.
 * @returns The schema.
 */
export const buildCreateSchema = (collection: ClientCollection) =>
  // The document schema is built from the config at runtime, so its type is only the form's values.
  z.object({
    document: z.preprocess(
      normalizeEmptyValues,
      buildDocumentSchema(z, collection, { mode: DocumentSchemaMode.SHAPE })
    ),
  }) as unknown as z.ZodType<DocumentFormValues, DocumentFormValues>
