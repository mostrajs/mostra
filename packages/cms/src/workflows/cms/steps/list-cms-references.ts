import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { formatEntityName } from "../../../lib/model/format-entity-name"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import type { RegistryCollection } from "../../../lib/collection/types/collection"
import type { Registry } from "../../../lib/registry/types/registry"
import type { Reference } from "../types/reference"

export type ListCmsReferencesInput = {
  /** The slug of the collection the document belongs to. */
  collection: string
  /** The document's id. */
  id: string
}

/** A relationship field that can point at a document, with the collection it is in. */
type ReferenceSource = { collection: RegistryCollection; field: string }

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
      if (kind === "relationship" && relationTo === target) {
        sources.push({ collection, field: name })
      }
    }
  }

  return sources
}

/**
 * Reads the live rows pointing at a document: for every relationship field of any collection whose
 * `relationTo` is the document's collection, the rows whose key holds its id, one `query.graph` per
 * field, which leaves soft-deleted rows out. A document pointing at itself is left out of its own
 * references. Without a field pointing at the collection, nothing is read.
 */
export const listCmsReferencesStep = createStep(
  "list-cms-references",
  async (input: ListCmsReferencesInput, { container }) => {
    const sources = listReferenceSources(
      getRegistry(container),
      input.collection
    )
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const references = await Promise.all(
      sources.map(async ({ collection, field }): Promise<Reference[]> => {
        const { data } = await query.graph({
          entity: formatEntityName(collection.key),
          fields: ["id"],
          filters: { [field]: input.id },
        })
        const ids = (data as { id: string }[]).map(({ id }) => id)
        const isOwnCollection = collection.slug === input.collection
        const otherIds = isOwnCollection
          ? ids.filter((id) => id !== input.id)
          : ids

        return otherIds.map((id) => ({
          collection: collection.slug,
          field,
          id,
        }))
      })
    )

    return new StepResponse<Reference[]>(references.flat())
  }
)
