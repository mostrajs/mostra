import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  buildReadPlacement,
  buildRelationPlacements,
  listMediaSlots,
  type DocumentRead,
  type MediaRecords,
  type MediaSlot,
  type ReadPlacement,
} from "../../../lib/document"
import {
  type AbstractMediaProvider,
  MEDIA_REFERENCES,
  type MediaReference,
} from "../../../lib/media-provider"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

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
 * @param relationPlacements - Where each relation's related documents have media, by the relation's name.
 * @returns The fields.
 */
const listReadSlots = (
  document: Record<string, unknown>,
  placement: ReadPlacement,
  relationPlacements: Record<string, ReadPlacement>
): MediaSlot[] => {
  const slots = listMediaSlots(document, placement)

  for (const [relation, relationPlacement] of Object.entries(
    relationPlacements
  )) {
    for (const related of listRelatedDocuments(document[relation])) {
      slots.push(...listMediaSlots(related, relationPlacement))
    }
  }

  return slots
}

/** The values of the documents' media fields, each once, by the kind of value a field stores. */
type MediaValues = Record<MediaReference, Set<string>>

/**
 * Puts the values of one media field among the values of its kind.
 *
 * @param mediaValues - The values found so far, which it fills.
 * @param slot - The media field and its values.
 */
const pushSlotValues = (mediaValues: MediaValues, slot: MediaSlot): void => {
  const referenceValues = mediaValues[slot.field.stores!]

  for (const value of slot.values) {
    referenceValues.add(value)
  }
}

/**
 * Lists the values of the documents' media fields, their blocks' and their related documents' included,
 * each once, by kind.
 *
 * @param documents - The documents, with their areas and related documents under their names.
 * @param placement - Where the collection's documents have media.
 * @param relationPlacements - Where each relation's related documents have media, by the relation's name.
 * @returns The values, by kind.
 */
const listMediaValues = (
  documents: Record<string, unknown>[],
  placement: ReadPlacement,
  relationPlacements: Record<string, ReadPlacement>
): MediaValues => {
  const mediaValues = Object.fromEntries(
    MEDIA_REFERENCES.map((reference) => [reference, new Set<string>()])
  ) as MediaValues
  const slots = documents.flatMap((document) =>
    listReadSlots(document, placement, relationPlacements)
  )

  for (const slot of slots) {
    pushSlotValues(mediaValues, slot)
  }

  return mediaValues
}

/**
 * Reads the records of the values through the media provider, one call per kind with values, and builds
 * the provider only when there is a value to read.
 *
 * @param buildProvider - Builds the config's media provider.
 * @param mediaValues - The values, by kind.
 * @returns The records, by kind, empty for a kind without values.
 */
const listMediaRecords = async (
  buildProvider: () => Promise<AbstractMediaProvider>,
  mediaValues: MediaValues
): Promise<MediaRecords> => {
  const records = Object.fromEntries(
    MEDIA_REFERENCES.map((reference) => [reference, []])
  ) as unknown as MediaRecords
  const references = MEDIA_REFERENCES.filter(
    (reference) => mediaValues[reference].size
  )

  if (!references.length) {
    return records
  }

  const provider = await buildProvider()

  for (const reference of references) {
    records[reference] = await provider.retrieve(
      [...mediaValues[reference]],
      reference
    )
  }

  return records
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
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const placement = buildReadPlacement(registry, collection)
    const relationPlacements = buildRelationPlacements(registry, collection)
    const mediaValues = listMediaValues(
      input.documents,
      placement,
      relationPlacements
    )
    const records = await listMediaRecords(
      () => cmsService.buildMediaProvider(container),
      mediaValues
    )

    return new StepResponse<DocumentRead>({
      placement,
      records,
      relationPlacements,
    })
  }
)
