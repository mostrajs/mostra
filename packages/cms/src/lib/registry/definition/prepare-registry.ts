import { formatContentTypePath, type Config } from "../../config"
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
  const areaModel = areaEntity ? prepareAreaModel(areaEntity) : undefined
  const context = prepareConfigContext(config)
  const described: Record<string, Omit<PreparedCollection, "storeQuery">> = {}
  const blocks: Record<string, RegistryBlock> = {}

  // Without an area model the config has no blocks: a block would have pointed at one.
  if (areaModel) {
    for (const entry of context.blocks) {
      validateContentTypeSlug(
        entry.slug,
        blocks,
        formatContentTypePath("block", entry.slug)
      )

      blocks[entry.slug] = prepareBlock(entry, areaModel.description, context)
    }
  }

  for (const entry of config.collections) {
    validateContentTypeSlug(
      entry.slug,
      described,
      formatContentTypePath("collection", entry.slug)
    )

    described[entry.slug] = prepareCollection(
      entry,
      areaModel?.description,
      context
    )
  }

  const prepared = prepareStoreQueries(described, config.collections, {
    blocks,
    maxDepth: context.maxDepth,
  })

  const { collections, routes } = prepareRoutes(
    config,
    prepared,
    context.translationNs
  )

  validateIdPrefixes(areaModel?.area, collections, blocks)
  validateTableNames(config)

  const media = prepareMedia(config.media)
  const contentTypes = [
    ...Object.values(collections).map(({ slug, fields }) => ({
      path: formatContentTypePath("collection", slug),
      fields,
    })),
    ...Object.values(blocks).map(({ slug, fields }) => ({
      path: formatContentTypePath("block", slug),
      fields,
    })),
  ]

  validateMediaProviderFields(contentTypes, media)
  validateTranslatableFields(contentTypes, context.defaultLocale)

  return Object.freeze({
    module: config.module,
    area: areaModel?.area,
    collections,
    routes,
    blocks,
    maxDepth: context.maxDepth,
    defaultLocale: context.defaultLocale,
    media,
    translationNs: context.translationNs,
  })
}
