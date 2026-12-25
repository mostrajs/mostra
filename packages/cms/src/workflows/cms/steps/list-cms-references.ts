import type { RemoteQueryFunction } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { formatEntityName } from "../../../lib/model"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { RegistryCollection } from "../../../lib/collection"
import type { Registry } from "../../../lib/registry"
import type { DocumentReference } from "../types/document-reference"
import { FieldType } from "../../../lib/config"

export type ListCmsReferencesInput = {
  /** The slug of the collection the document belongs to. */
  collection: string
  /** The document's id. */
  id: string
}

/** A relationship field that can point at a document, with the collection it is in. */
type ReferenceSource = { collection: RegistryCollection; field: string }

/**
 * Builds the filter that finds the rows whose field holds a document: its foreign key, or for a
 * `manyToMany` the relation's rows, which Query reads through the pivot table.
 *
 * @param source - The field and its collection.
 * @param id - The document's id.
 * @returns The filter.
 */
const buildReferenceFilter = (
  { collection, field }: ReferenceSource,
  id: string
): Record<string, unknown> => {
  const relation = collection.idsKeyRelations[field]

  return relation ? { [relation]: { id } } : { [field]: id }
}

/**
 * Lists the relationship fields of every collection that point at a collection.
 *
 * @param registry - The resolved registry.
 * @param target - The slug of the collection pointed at.
 * @returns The fields, each with its collection.
 */
const listReferenceSources = (
  { collections }: Registry,
  target: string
): ReferenceSource[] => {
  const sources: ReferenceSource[] = []

  for (const collection of Object.values(collections)) {
    for (const { name, kind, relationTo } of collection.fields) {
      if (kind === FieldType.RELATIONSHIP && relationTo === target) {
        sources.push({ collection, field: name })
      }
    }
  }

  return sources
}

/**
 * Reads the live rows of one source field that point at the document, the document itself left out.
 *
 * @param query - Medusa's Query.
 * @param source - The collection and the field that may point at the document.
 * @param input - The step's input: the document's collection and id.
 * @returns The references of the field.
 */
const listSourceReferences = async (
  query: Pick<RemoteQueryFunction, "graph">,
  source: ReferenceSource,
  input: ListCmsReferencesInput
): Promise<DocumentReference[]> => {
  const { collection, field } = source
  const { data } = await query.graph({
    entity: formatEntityName(collection.key),
    fields: ["id"],
    filters: buildReferenceFilter(source, input.id),
  })
  const ids = (data as { id: string }[]).map(({ id }) => id)
  const isOwnCollection = collection.slug === input.collection
  const otherIds = isOwnCollection ? ids.filter((id) => id !== input.id) : ids

  return otherIds.map((id) => ({ collection: collection.slug, field, id }))
}

/**
 * Reads the live rows pointing at a document: for every relationship field of any collection whose
 * `relationTo` is the document's collection, the rows whose key holds its id, or whose `manyToMany` holds
 * it, one `query.graph` per field, which leaves soft-deleted rows out. A document pointing at itself is left out of its own
 * references. Without a field pointing at the collection, nothing is read.
 */
export const listCmsReferencesStep = createStep(
  "list-cms-references",
  async (input: ListCmsReferencesInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const registry = await cmsService.getRegistry()
    const sources = listReferenceSources(registry, input.collection)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const references = await Promise.all(
      sources.map((source) => listSourceReferences(query, source, input))
    )

    return new StepResponse<DocumentReference[]>(references.flat())
  }
)
