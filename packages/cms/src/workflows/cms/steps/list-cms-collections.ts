import { pluralize } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { listReachableBlocks } from "../../../lib/block/list-reachable-blocks"
import type { ClientBlock, RegistryBlock } from "../../../lib/block/types/block"
import type {
  ClientCollection,
  RegistryCollection,
} from "../../../lib/collection/types/collection"
import { prepareLiveFields } from "../../../lib/field/definition/prepare-live-fields"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { ClientText } from "../../../lib/config/types/text"
import type { Registry } from "../../../lib/registry/types/registry"
import type { CollectionWithCount } from "../types/collection"

type ListAndCount = (
  filters: Record<string, unknown>,
  config: { take: number; select: string[] }
) => Promise<[unknown[], number]>

/**
 * Describes a block type for the Admin: what its card shows and checks. Collections share a block type,
 * so whether its fields are needed at a publish or at every save depends on the collection.
 *
 * @param block - The registry's block type.
 * @param drafts - Whether the collection whose areas reach it has drafts.
 * @returns The block type as the Admin sees it.
 */
const buildClientBlock = (
  { slug, idPrefix, labels, fields, areas, admin }: RegistryBlock,
  drafts: boolean
): ClientBlock<ClientText> => ({
  slug,
  idPrefix,
  labels,
  fields: drafts ? fields : prepareLiveFields(fields),
  areas,
  admin,
})

/**
 * Describes a collection for the Admin, with every block type its areas reach, at any depth,
 * described once, in the order the areas first name them, and the registry's `maxDepth`.
 *
 * @param collection - The registry's collection.
 * @param registry - The registry, with its block types.
 * @returns The collection as the Admin sees it.
 */
const buildClientCollection = (
  {
    slug,
    idPrefix,
    labels,
    drafts,
    singleton,
    store,
    admin,
    columns,
    unique,
    fields,
    areas,
    validationScopes,
  }: RegistryCollection,
  { blocks, maxDepth }: Registry
): ClientCollection<ClientText> => ({
  slug,
  idPrefix,
  labels,
  drafts,
  singleton,
  store,
  admin,
  columns,
  unique,
  fields,
  areas,
  validationScopes,
  blocks: listReachableBlocks(areas, blocks).map((block) =>
    buildClientBlock(block, drafts)
  ),
  maxDepth,
})

/**
 * Counts a collection's documents through the service's generated `listAndCount<Plural key>` method,
 * which leaves out soft-deleted documents and counts drafts and published ones alike; one id is read.
 *
 * @param service - The module's service.
 * @param key - The collection's service key.
 * @returns The number of documents.
 */
const countDocuments = async (
  service: Record<string, ListAndCount>,
  key: string
): Promise<number> => {
  const [, count] = await service[`listAndCount${pluralize(key)}`](
    {},
    { take: 1, select: ["id"] }
  )

  return count
}

/**
 * Lists the registered collections as the Admin sees them, each with its number of documents and every
 * block type its areas allow.
 */
export const listCmsCollectionsStep = createStep(
  "list-cms-collections",
  async (_input: void, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const registry = await cms.getRegistry()
    const service = container.resolve<Record<string, ListAndCount>>(
      registry.module
    )
    const collections = await Promise.all(
      Object.values(registry.collections).map(async (collection) => {
        const clientCollection = buildClientCollection(collection, registry)
        const count = await countDocuments(service, collection.key)

        return { ...clientCollection, count }
      })
    )

    return new StepResponse<CollectionWithCount[]>(collections)
  }
)
