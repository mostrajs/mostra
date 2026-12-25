import type { RegistryCollection } from "../../collection"
import type { Registry } from "../../registry"
import type { DocumentRead, MediaRecords } from "../types/document-read"
import { buildReadPlacement } from "./build-read-placement"
import { buildRelationPlacements } from "./build-relation-placements"

/**
 * Builds what `buildReadDocument` takes for a collection's documents: where they and their related documents
 * have media and rich text, and the media records found. The fields of the placements have functions, so a step
 * builds them from the registry itself and never hands them on.
 *
 * @param registry - The registry.
 * @param collection - The collection.
 * @param records - The media records found.
 * @returns The read.
 */
export const buildDocumentRead = (
  registry: Registry,
  collection: RegistryCollection,
  records: MediaRecords
): DocumentRead => {
  const placement = buildReadPlacement(registry, collection)
  const relationPlacements = buildRelationPlacements(registry, collection)

  return { placement, records, relationPlacements }
}
