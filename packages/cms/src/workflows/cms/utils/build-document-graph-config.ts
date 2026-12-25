import type { RegistryCollection } from "../../../lib/collection"
import { formatEntityName } from "../../../lib/model"
import type { DocumentGraphConfig } from "../types/document-graph"
import type { DocumentReadPlan } from "../types/document-read-plan"

/**
 * Builds what a step hands `query.graph` to read a collection's documents: the collection's entity, the
 * read's fields and Query context, and the filters.
 *
 * @param collection - The documents' collection.
 * @param read - The fields to read, with the selection's context.
 * @param filters - The filters that find the documents.
 * @returns The config, without a page.
 */
export const buildDocumentGraphConfig = (
  collection: Pick<RegistryCollection, "key">,
  read: DocumentReadPlan,
  filters: Record<string, unknown>
): DocumentGraphConfig => {
  const entity = formatEntityName(collection.key)
  const graphConfig: DocumentGraphConfig = {
    entity,
    fields: read.fields,
    filters,
  }

  if (read.context) {
    graphConfig.context = read.context
  }

  return graphConfig
}
