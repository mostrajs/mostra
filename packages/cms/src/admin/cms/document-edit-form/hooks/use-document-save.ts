import type { ClientCollection } from "../../../../lib/collection/types/collection"
import type { AdminDocument } from "../../../../workflows/cms/types/admin-document"
import {
  useCreateDocument,
  useUpdateDocument,
} from "../../../hooks/api/documents/documents"
import { buildCreatePayload, buildUpdatePayload } from "../config"

/** What a save hands to its mutation: what to do once it passed or failed. */
type SaveOptions = Parameters<
  ReturnType<typeof useUpdateDocument>["mutateAsync"]
>[1]

/** What the form knows of a save beyond the values it sends. */
type SaveState = {
  /** The form's values as the editor left them. */
  current: Record<string, unknown>
  /** The values the form opened with. */
  defaults: Record<string, unknown>
  /** The number of the version the form edits; `null` for a document without versions. */
  baseVersion: number | null
}

/**
 * Saves a document's form: a create while the document does not exist, a singleton's before its first
 * save, and an update once it does, each with the body it takes.
 *
 * @param collection - The document's collection, reduced to what the form edits.
 * @param document - The document, `null` before it exists.
 * @returns `save`, which sends the values with the form's state and the mutation's options, and whether
 * a save runs.
 */
export const useDocumentSave = (
  collection: ClientCollection,
  document: AdminDocument | null
) => {
  const create = useCreateDocument(collection.slug)
  const update = useUpdateDocument(collection.slug, document?.id ?? "")

  /**
   * Sends the values as a create or an update.
   *
   * @param values - The values to send, the chosen files uploaded.
   * @param state - The form's values, the ones it opened with, and the version it edits.
   * @param options - What to do once the save passed or failed.
   * @returns The mutation's promise.
   */
  const save = (
    values: Record<string, unknown>,
    { current, defaults, baseVersion }: SaveState,
    options: SaveOptions
  ) =>
    document
      ? update.mutateAsync(
          buildUpdatePayload(
            collection,
            values,
            current,
            defaults,
            baseVersion
          ),
          options
        )
      : create.mutateAsync(buildCreatePayload(values), options)

  return { save, isPending: create.isPending || update.isPending }
}
