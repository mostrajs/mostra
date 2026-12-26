import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  listReachableBlocks,
  type ClientBlock,
  type RegistryBlock,
} from "../../../lib/block"
import type {
  ClientCollection,
  RegistryCollection,
} from "../../../lib/collection"
import type { ReferenceFields } from "../../../lib/document"
import { prepareLiveFields } from "../../../lib/field"
import {
  formatGeneratedMethodName,
  GeneratedMethodVerb,
} from "../../../lib/model"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { ClientText } from "../../../lib/config"
import type { Registry } from "../../../lib/registry"
import type { CollectionWithCount } from "../types/collection"
import { omitFieldFormats } from "../utils/omit-field-formats"
import { prepareTranslatableFields } from "../utils/prepare-translatable-fields"

export type ListCmsCollectionsInput = {
  /** The fields Medusa's translation settings list per model reference. */
  translatable_fields: ReferenceFields
}

type ListAndCount = (
  filters: Record<string, unknown>,
  config: { take: number; select: string[] }
) => Promise<[unknown[], number]>

/**
 * Describes a block type for the Admin: what its card shows and checks, and which fields an editor may
 * translate. Collections share a block type, so whether its fields are needed at a publish or at every
 * save depends on the collection.
 *
 * @param block - The registry's block type.
 * @param drafts - Whether the collection whose areas reach it has drafts.
 * @param translatableFields - The fields Medusa's translation settings list per model reference.
 * @returns The block type as the Admin sees it.
 */
const buildClientBlock = (
  { key, slug, idPrefix, labels, fields, areas, admin }: RegistryBlock,
  drafts: boolean,
  translatableFields: ReferenceFields
): ClientBlock<ClientText> => {
  const markedFields = prepareTranslatableFields(
    key,
    fields,
    translatableFields
  )
  const requiredFields = drafts ? markedFields : prepareLiveFields(markedFields)
  const clientFields = omitFieldFormats(requiredFields)

  return {
    slug,
    idPrefix,
    labels,
    fields: clientFields,
    areas,
    admin,
  }
}

/**
 * Describes a collection for the Admin, with every block type its areas reach, at any depth,
 * described once, in the order the areas first name them, the registry's `maxDepth`, and which fields an
 * editor may translate.
 *
 * @param collection - The registry's collection.
 * @param registry - The registry, with its block types.
 * @param translatableFields - The fields Medusa's translation settings list per model reference.
 * @returns The collection as the Admin sees it.
 */
const buildClientCollection = (
  {
    key,
    slug,
    idPrefix,
    labels,
    drafts,
    singleton,
    inStore,
    admin,
    columns,
    uniqueColumns,
    fields,
    areas,
    validationScopes,
  }: RegistryCollection,
  { blocks, maxDepth }: Registry,
  translatableFields: ReferenceFields
): ClientCollection<ClientText> => {
  const markedFields = prepareTranslatableFields(
    key,
    fields,
    translatableFields
  )
  const clientFields = omitFieldFormats(markedFields)
  const clientBlocks = listReachableBlocks(areas, blocks).map((block) =>
    buildClientBlock(block, drafts, translatableFields)
  )

  return {
    slug,
    idPrefix,
    labels,
    drafts,
    singleton,
    inStore,
    admin,
    columns,
    uniqueColumns,
    fields: clientFields,
    areas,
    validationScopes,
    blocks: clientBlocks,
    maxDepth,
  }
}

/**
 * Counts a collection's documents through the service's generated `listAndCount<Plural key>` method,
 * which leaves out soft-deleted documents and counts drafts and published ones alike; one id is read.
 *
 * @param contentService - The service of the content module, which holds every registered model.
 * @param key - The collection's service key.
 * @returns The number of documents.
 */
const countDocuments = async (
  contentService: Record<string, ListAndCount>,
  key: string
): Promise<number> => {
  const [, count] = await contentService[
    formatGeneratedMethodName(GeneratedMethodVerb.LIST_AND_COUNT, key)
  ]({}, { take: 1, select: ["id"] })

  return count
}

/**
 * Lists the registered collections as the Admin sees them, each with its number of documents and every
 * block type its areas allow. A field is translatable when its column is marked `.translatable()` and
 * Medusa's translation settings of its model list it.
 */
export const listCmsCollectionsStep = createStep(
  "list-cms-collections",
  async (input: ListCmsCollectionsInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const registry = await cmsService.getRegistry()
    const contentService = container.resolve<Record<string, ListAndCount>>(
      registry.module
    )
    const collections = await Promise.all(
      Object.values(registry.collections).map(async (collection) => {
        const clientCollection = buildClientCollection(
          collection,
          registry,
          input.translatable_fields
        )
        const count = await countDocuments(contentService, collection.key)

        return { ...clientCollection, count }
      })
    )

    return new StepResponse<CollectionWithCount[]>(collections)
  }
)
