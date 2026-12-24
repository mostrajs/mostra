import { z } from "zod"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import {
  buildDocumentSchema,
  DocumentSchemaMode,
} from "../../../../../lib/document/admin-shared"
import type { DocumentFormValues } from "../../types/document-form"
import { normalizeDocumentValues } from "./normalize-document-values"

/**
 * Builds the form's schema from the collection's schema, the one the server checks, over the fields and
 * areas the form edits. It checks what every save checks, as the server checks what a publish needs. An
 * optional validation scope passes empty or complete, as on the server.
 *
 * @param collection - The document's collection, reduced to what the form edits.
 * @returns The schema.
 */
export const buildEditSchema = (collection: ClientCollection) =>
  // The document schema is built from the config at runtime, so its type is only the form's values.
  z.object({
    document: z.preprocess(
      (document) =>
        normalizeDocumentValues(
          collection,
          document as Record<string, unknown>
        ),
      // The form hands over only the part to check, so only the fields it has are required.
      buildDocumentSchema(z, collection, {
        mode: DocumentSchemaMode.SHAPE,
        partial: true,
        scopes: collection.validationScopes,
      })
    ),
  }) as unknown as z.ZodType<DocumentFormValues, DocumentFormValues>
