import type { RegistryCollection } from "../../../lib/collection"
import {
  buildStoreReadContext,
  buildStoreReadFields,
  buildStoreSelection,
  hasSelectedAreas,
} from "../../../lib/document"
import type { Registry } from "../../../lib/registry"
import type { DocumentReadPlan } from "../types/document-read-plan"

/**
 * Builds the read of the fields a store's request selects, through `buildStoreSelection` and
 * `buildStoreReadFields`: only the columns, areas, block types and block fields they name. A path through
 * a relation to a registered collection reads its published documents only, through the Query context of
 * `buildStoreReadContext`, which the host's module service reads as it extends `MostraService`. A key of
 * ids read with its relation's path so holds the ids of the published documents only.
 *
 * @param registry - The resolved registry.
 * @param collection - The documents' collection.
 * @param fields - The fields Medusa resolved for the request.
 * @returns The read, with areas when the fields name one.
 */
export const buildSelectedRead = (
  registry: Registry,
  collection: RegistryCollection,
  fields: string[]
): DocumentReadPlan => {
  const selection = buildStoreSelection(registry, collection, fields)
  const readFields = buildStoreReadFields(registry, collection, selection)
  const withAreas = hasSelectedAreas(selection)
  const context = buildStoreReadContext(selection)
  const read: DocumentReadPlan = { fields: readFields, withAreas, selection }

  if (context) {
    read.context = context
  }

  return read
}
