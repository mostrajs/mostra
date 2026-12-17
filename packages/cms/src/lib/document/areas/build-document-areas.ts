import { findAreaRow } from "../utils/find-area-row"
import { listAreaRows } from "../utils/list-area-rows"
import type { RegistryCollection } from "../../collection/types/collection"
import type { DocumentAreas } from "../types/document-areas"
import type { Registry } from "../../registry/types/registry"
import { buildAreaBlocks } from "./build-area-blocks"

/**
 * Turns a document as `query.graph` reads it into its areas as the API serves them: each area of the
 * collection under its name, an empty one as `[]`, with its blocks ordered by `mostra_rank` across block types,
 * and under each block its type's areas, built the same way at any depth down to `maxDepth`.
 *
 * An area of the document is its row without a `mostra_parent_id`; a block's area is the row of that name
 * whose `mostra_parent_id` is the block's id. A block whose type is configured but no longer in its area's or
 * area's list is stale, and is marked `mostra_allowed: false`.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The document, with every area row of it under `mostra_areas`, nested ones included.
 * @returns The document's areas.
 */
export const buildDocumentAreas = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>
): DocumentAreas => {
  const rows = listAreaRows(document)

  return Object.fromEntries(
    collection.areas.map((area) => [
      area.name,
      buildAreaBlocks(registry, rows, area, findAreaRow(rows, area.name), 1),
    ])
  )
}
