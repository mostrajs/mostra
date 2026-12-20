import { pluralize } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { RegistryField } from "../../../lib/field/types/field"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import { listHeldIds } from "../../../lib/document/relations/list-held-ids"
import type { RelatedDocuments } from "../types/related-documents"

export type ListCmsRelatedDocumentsInput = {
  /** The collection's slug. */
  collection: string
  /** The values to check, a body's or a version's. */
  document: Record<string, unknown>
}

type List = (
  filters: Record<string, unknown>,
  config: { select: string[] }
) => Promise<{ id: string }[]>

/** A relationship field with one id it holds, and the collection the id is of. */
type HeldRelation = { field: string; target: string; id: string }

/**
 * Lists the ids the relationship fields hold, one entry per id: a `belongsTo`'s one id, or each id of a
 * `manyToMany`'s list.
 *
 * @param fields - The collection's fields.
 * @param document - The values to check.
 * @returns The relations, without a field left out or empty.
 */
const listHeldRelations = (
  fields: RegistryField[],
  document: Record<string, unknown>
): HeldRelation[] =>
  fields
    .filter(({ kind }) => kind === "relationship")
    .flatMap(({ name, relationTo }) =>
      listHeldIds(document[name]).map((id) => ({
        field: name,
        target: relationTo!,
        id,
      }))
    )

/**
 * Lists the ids the relations hold of one collection.
 *
 * @param relations - The relations.
 * @param target - The slug of the collection.
 * @returns The ids.
 */
const listTargetIds = (relations: HeldRelation[], target: string): string[] =>
  relations.filter((relation) => relation.target === target).map(({ id }) => id)

/**
 * Reads which ids the document's relationship fields hold are live documents of their targets: one
 * read per target collection, through its generated list method, which leaves soft-deleted documents
 * out, a draft kept. A field left out or empty is not read, and without one nothing is.
 */
export const listCmsRelatedDocumentsStep = createStep(
  "list-cms-related-documents",
  async (input: ListCmsRelatedDocumentsInput, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cms.getCollection(input.collection)
    const relations = listHeldRelations(collection.fields, input.document)
    const targets = [...new Set(relations.map(({ target }) => target))]
    const service = container.resolve<Record<string, List>>(registry.module)
    const liveIds = new Map<string, string[]>()

    await Promise.all(
      targets.map(async (target) => {
        const { collection: targetCollection } = await cms.getCollection(target)
        const ids = listTargetIds(relations, target)
        const rows = await service[`list${pluralize(targetCollection.key)}`](
          { id: ids },
          { select: ["id"] }
        )

        const rowIds = rows.map(({ id }) => id)

        liveIds.set(target, rowIds)
      })
    )

    const related: RelatedDocuments = {}

    for (const { field, target, id } of relations) {
      related[field] ??= []

      if (liveIds.get(target)?.includes(id)) {
        related[field].push(id)
      }
    }

    return new StepResponse<RelatedDocuments>(related)
  }
)
