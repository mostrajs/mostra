import type { ClientCollection } from "../../../../../lib/collection/types/collection"
import type { AdminDocument } from "../../../../../workflows/cms/types/admin-document"
import {
  useCreateDocument,
  useUpdateDocument,
} from "../../../../hooks/api/documents/documents"
import { buildUpdatePayload } from "../utils/build-update-payload"

/** What a save hands to its mutation: what to do once it passed or failed. */
type SaveOptions = Parameters<
  ReturnType<typeof useUpdateDocument>["mutateAsync"]
>[1]

/**
 * Saves a document's form: a create while the document does not exist, a singleton's before its first
 * save, and an update once it does. A create sends the values as they are, a field the editor left empty
 * as `null`, so the server does not give it its default.
 *
 * @param collection - The document's collection.
 * @param document - The document, `null` before it exists.
 * @returns `save`, which sends the values with the version the form edits and the mutation's options,
 * and whether a save runs.
 */
export const useDocumentSave = (
  collection: ClientCollection,
  document: AdminDocument | null
) => {
  const create = useCreateDocument(collection.slug)
  // After the first save the page still reads the new document, so its id comes from the answer.
  const saved = document ?? create.data?.document
  const update = useUpdateDocument(collection.slug, saved?.id ?? "")

  /**
   * Sends the values as a create or an update.
   *
   * @param values - The values to send, the chosen files uploaded.
   * @param baseVersion - The number of the version the form edits, or `null` without versions.
   * @param options - What to do once the save passed or failed.
   * @returns The mutation's promise.
   */
  const save = (
    values: Record<string, unknown>,
    baseVersion: number | null,
    options: SaveOptions
  ) =>
    saved
      ? update.mutateAsync(buildUpdatePayload(values, baseVersion), options)
      : create.mutateAsync(values, options)

  return { save, isPending: create.isPending || update.isPending }
}
