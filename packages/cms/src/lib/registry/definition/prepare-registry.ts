import { formatContentTypePath } from "../../config/utils/format-content-type-path"
import { findAreaModel } from "../../area/model/find-area-model"
import { prepareAreaModel } from "../../area/model/prepare-area-model"
import { prepareBlock } from "../../block/prepare-block"
import { prepareCollection } from "../../collection/definition/prepare-collection"
import { prepareStoreQueries } from "../../collection/store/prepare-store-queries"
import type { RegistryBlock } from "../../block/types/block"
import type { PreparedCollection } from "../../collection/types/collection"
import { prepareMedia } from "../../media/prepare-media"
import { prepareLinkPolicy } from "../../field/link-policy/prepare-link-policy"
import { prepareRichTextFeatures } from "../../field/rich-text/prepare-rich-text-features"
import { DEFAULT_FEATURES } from "../../../shared/rich-text/features/constants/default-features"
import { validateMediaProviderFields } from "./validate-media-provider-fields"
import { prepareRoutes } from "../routes/prepare-routes"
import { validateContentTypeSlug } from "../slug/validate-content-type-slug"
import { validateIdPrefixes } from "./validate-id-prefixes"
import { validateTableNames } from "./validate-table-names"
import { DEFAULT_LINK_POLICY } from "../../../shared/sanitize/constants/link-policy"
import type { Config } from "../../config/types/config"
import type { Registry } from "../types/registry"
import { prepareMaxDepth } from "./prepare-max-depth"
import { validateTranslationNs } from "./validate-translation-ns"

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
  const blockConfigs = config.blocks ?? []
  const described: Record<string, Omit<PreparedCollection, "storeQuery">> = {}
  const blocks: Record<string, RegistryBlock> = {}
  const fieldDefaults = {
    linkPolicy: prepareLinkPolicy(
      config.linkPolicy,
      DEFAULT_LINK_POLICY,
      "config"
    ),
    richTextFeatures: prepareRichTextFeatures(
      config.richText?.features,
      { defaultFeatures: DEFAULT_FEATURES },
      DEFAULT_FEATURES,
      "config: richText"
    ),
  }

  const maxDepth = prepareMaxDepth(config.maxDepth)
  const translationNs = validateTranslationNs(config.admin?.translationNs)

  // Without an area model the config has no blocks: a block would have pointed at one.
  if (areaModel) {
    for (const entry of blockConfigs) {
      validateContentTypeSlug(
        entry.slug,
        blocks,
        formatContentTypePath("block", entry.slug)
      )

      blocks[entry.slug] = prepareBlock(
        entry,
        areaModel.description,
        blockConfigs,
        fieldDefaults,
        translationNs
      )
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
      blockConfigs,
      fieldDefaults,
      config.collections,
      translationNs
    )
  }

  const prepared = prepareStoreQueries(described, config.collections, {
    blocks,
    maxDepth,
  })

  const { collections, routes } = prepareRoutes(config, prepared, translationNs)

  validateIdPrefixes(areaModel?.area, collections, blocks)
  validateTableNames(config)

  const media = prepareMedia(config.media)

  validateMediaProviderFields(
    [
      ...Object.values(collections).map(({ slug, fields }) => ({
        path: formatContentTypePath("collection", slug),
        fields,
      })),
      ...Object.values(blocks).map(({ slug, fields }) => ({
        path: formatContentTypePath("block", slug),
        fields,
      })),
    ],
    media
  )

  return Object.freeze({
    module: config.module,
    area: areaModel?.area,
    collections,
    routes,
    blocks,
    maxDepth,
    media,
    translationNs,
  })
}
