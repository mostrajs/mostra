import { formatContentTypePath, type Config } from "../../config"
import type { RegistryField } from "../../field"
import { findAreaModel, prepareAreaModel } from "../../area"
import { prepareBlock, type RegistryBlock } from "../../block"
import {
  prepareCollection,
  prepareStoreQueries,
  type PreparedCollection,
} from "../../collection"
import { prepareMedia } from "../../media"
import { prepareRoutes } from "../routes/prepare-routes"
import { validateContentTypeSlug } from "../slug/validate-content-type-slug"
import { prepareConfigContext } from "./prepare-config-context"
import { validateTableNames } from "./validate-table-names"
import type { ContentTypeFields } from "../types/content-type-fields"
import type { Registry } from "../types/registry"
import { validateIdPrefixes } from "./validate-id-prefixes"
import { validateMediaProviderFields } from "./validate-media-provider-fields"
import { validateTranslatableFields } from "./validate-translatable-fields"

/**
 * Checks a config against its models and resolves it into the registry.
 *
 * @param config - The project's CMS config.
 * @returns The registry, frozen at its top level only: its collections and blocks are plain objects that
 * no code changes.
 * @throws At the first problem found, as Medusa's DML does.
 */
export const prepareRegistry = (config: Config): Registry => {
  const areaEntity = findAreaModel(config)
  const preparedAreaModel = areaEntity
    ? prepareAreaModel(areaEntity)
    : undefined
  const context = prepareConfigContext(config)
  const describedCollections: Record<
    string,
    Omit<PreparedCollection, "storeQuery">
  > = {}
  const blocks: Record<string, RegistryBlock> = {}

  // Without an area model the config has no blocks: a block would have pointed at one.
  if (preparedAreaModel) {
    for (const blockConfig of context.blocks) {
      validateContentTypeSlug(
        blockConfig.slug,
        blocks,
        formatContentTypePath("block", blockConfig.slug)
      )

      blocks[blockConfig.slug] = prepareBlock(
        blockConfig,
        preparedAreaModel.description,
        context
      )
    }
  }

  for (const collectionConfig of config.collections) {
    validateContentTypeSlug(
      collectionConfig.slug,
      describedCollections,
      formatContentTypePath("collection", collectionConfig.slug)
    )

    describedCollections[collectionConfig.slug] = prepareCollection(
      collectionConfig,
      preparedAreaModel?.description,
      context
    )
  }

  const preparedCollections = prepareStoreQueries(
    describedCollections,
    config.collections,
    { blocks, maxDepth: context.maxDepth }
  )

  const { collections, routes } = prepareRoutes(
    config,
    preparedCollections,
    context.translationNs
  )

  validateIdPrefixes(preparedAreaModel?.areaModel, collections, blocks)
  validateTableNames(config)

  const media = prepareMedia(config.media)
  const contentTypes = listContentTypeFields(collections, blocks)

  validateMediaProviderFields(contentTypes, media)
  validateTranslatableFields(contentTypes, context.defaultLocale)

  return Object.freeze({
    module: config.module,
    areaModel: preparedAreaModel?.areaModel,
    collections,
    routes,
    blocks,
    maxDepth: context.maxDepth,
    defaultLocale: context.defaultLocale,
    media,
    translationNs: context.translationNs,
  })
}

/**
 * Lists the fields of every collection, then of every block type, each with the path of its config.
 *
 * @param collections - The collections, keyed by slug.
 * @param blocks - The block types, keyed by slug.
 * @returns The fields of each content type.
 */
const listContentTypeFields = (
  collections: Record<string, { slug: string; fields: RegistryField[] }>,
  blocks: Record<string, { slug: string; fields: RegistryField[] }>
): ContentTypeFields[] => {
  const collectionFields = Object.values(collections).map(
    ({ slug, fields }) => ({
      path: formatContentTypePath("collection", slug),
      fields,
    })
  )
  const blockFields = Object.values(blocks).map(({ slug, fields }) => ({
    path: formatContentTypePath("block", slug),
    fields,
  }))

  return [...collectionFields, ...blockFields]
}
