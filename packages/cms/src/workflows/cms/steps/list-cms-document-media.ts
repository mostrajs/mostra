import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { buildReadPlacement } from "../../../lib/document/read-document/build-read-placement"
import { buildRelationPlacements } from "../../../lib/document/read-document/build-relation-placements"
import { listMediaSlots } from "../../../lib/document/media/list-media-slots"
import { MEDIA_STORES } from "../../../lib/media-provider/constants/media-stores"
import type { MediaStore } from "../../../lib/media-provider/types/media"
import { getCollection } from "../../../lib/registry/container/get-collection"
import { getMediaProvider } from "../../../lib/registry/container/get-media-provider"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import type {
  MediaRead,
  MediaRecords,
} from "../../../lib/document/types/media-read"
import type { MediaSlot } from "../../../lib/document/types/media-slot"
import type { ReadPlacement } from "../../../lib/document/types/read-placement"

export type ListCmsDocumentMediaInput = {
  /** The collection's slug. */
  collection: string
  /** The documents whose media fields are read, with their areas and related documents under their names. */
  documents: Record<string, unknown>[]
}

/**
 * Lists the documents a relation's value holds: the one of a `belongsTo`, or each of a list.
 *
 * @param value - The relation's value in a document, `null` or missing when it holds none.
 * @returns The related documents.
 */
const listRelatedDocuments = (value: unknown): Record<string, unknown>[] => {
  if (Array.isArray(value)) {
    return value
  }

  return value !== null && typeof value === "object"
    ? [value as Record<string, unknown>]
    : []
}

/**
 * Lists each media field of a document, of its blocks at any depth and of its related documents.
 *
 * @param document - The document, with its areas and related documents under their names.
 * @param placement - Where the collection's documents have media.
 * @param relations - Where each relation's related documents have media, by the relation's name.
 * @returns The fields.
 */
const listReadSlots = (
  document: Record<string, unknown>,
  placement: ReadPlacement,
  relations: Record<string, ReadPlacement>
): MediaSlot[] => {
  const slots = listMediaSlots(document, placement)

  for (const [relation, relationPlacement] of Object.entries(relations)) {
    for (const related of listRelatedDocuments(document[relation])) {
      slots.push(...listMediaSlots(related, relationPlacement))
    }
  }

  return slots
}

/**
 * Reads the media records the documents' media fields hold, their blocks' and their related documents'
 * included, through the config's media provider: each value once, one call per kind of stored value, and
 * none without values. Hands on where the documents and their related documents hold media too, so a later
 * transform can place or check the records without the registry.
 */
export const listCmsDocumentMediaStep = createStep(
  "list-cms-document-media",
  async (input: ListCmsDocumentMediaInput, { container }) => {
    const registry = getRegistry(container)
    const { collection } = getCollection(container, input.collection)
    const placement = buildReadPlacement(registry, collection)
    const relations = buildRelationPlacements(registry, collection)
    const values: Record<MediaStore, Set<string>> = {
      id: new Set(),
      url: new Set(),
    }

    for (const document of input.documents) {
      for (const slot of listReadSlots(document, placement, relations)) {
        slot.values.forEach((value) => values[slot.field.stores!].add(value))
      }
    }

    const records: MediaRecords = { id: [], url: [] }
    const stores = MEDIA_STORES.filter((store) => values[store].size)

    if (stores.length) {
      const provider = getMediaProvider(container)

      for (const store of stores) {
        records[store] = await provider.retrieve([...values[store]], store)
      }
    }

    return new StepResponse<MediaRead>({ placement, records, relations })
  }
)
