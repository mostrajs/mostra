import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { RegistryField } from "../../../lib/field"
import {
  formatGeneratedMethodName,
  GeneratedMethodVerb,
} from "../../../lib/model"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import { listHeldIds, type LiveRelatedIds } from "../../../lib/document"
import { FieldType } from "../../../lib/config"

export type ListCmsRelatedDocumentsInput = {
  /** The collection's slug. */
  collection: string
  /** The values to check, a body's or a version's. */
  document: Record<string, unknown>
}

type GeneratedListMethod = (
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
    .filter(({ kind }) => kind === FieldType.RELATIONSHIP)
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
 * Reads which of the ids the relations hold for one target collection are its live documents.
 *
 * @param cmsService - The CMS module's service.
 * @param contentService - The service of the content module, which holds every registered model.
 * @param relations - The relations the document holds.
 * @param target - The target collection's slug.
 * @returns The live ids.
 */
const listLiveTargetIds = async (
  cmsService: CmsModuleService,
  contentService: Record<string, GeneratedListMethod>,
  relations: HeldRelation[],
  target: string
): Promise<string[]> => {
  const { collection } = await cmsService.getCollection(target)
  const ids = listTargetIds(relations, target)
  const methodName = formatGeneratedMethodName(
    GeneratedMethodVerb.LIST,
    collection.key
  )
  const rows = await contentService[methodName]({ id: ids }, { select: ["id"] })

  return rows.map(({ id }) => id)
}

/**
 * Builds the related documents: each relationship field with the ids it holds that are live.
 *
 * @param relations - The relations the document holds.
 * @param liveIds - The live ids of each target collection, by its slug.
 * @returns The live ids by field, a field with none included.
 */
const buildLiveRelatedIds = (
  relations: HeldRelation[],
  liveIds: Record<string, string[]>
): LiveRelatedIds => {
  const liveRelatedIds: LiveRelatedIds = {}

  for (const { field, target, id } of relations) {
    liveRelatedIds[field] ??= []

    if (liveIds[target].includes(id)) {
      liveRelatedIds[field].push(id)
    }
  }

  return liveRelatedIds
}

/**
 * Reads which ids the document's relationship fields hold are live documents of their targets: one
 * read per target collection, through its generated list method, which leaves soft-deleted documents
 * out, a draft kept. A field left out or empty is not read, and without one nothing is.
 */
export const listCmsRelatedDocumentsStep = createStep(
  "list-cms-related-documents",
  async (input: ListCmsRelatedDocumentsInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const relations = listHeldRelations(collection.fields, input.document)
    const targets = [...new Set(relations.map(({ target }) => target))]
    const contentService = container.resolve<
      Record<string, GeneratedListMethod>
    >(registry.module)
    const targetIds = await Promise.all(
      targets.map((target) =>
        listLiveTargetIds(cmsService, contentService, relations, target)
      )
    )
    const liveIds = Object.fromEntries(
      targets.map((target, index) => [target, targetIds[index]])
    )
    const liveRelatedIds = buildLiveRelatedIds(relations, liveIds)

    return new StepResponse<LiveRelatedIds>(liveRelatedIds)
  }
)
