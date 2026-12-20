import { formatContentTypePath } from "../../config/utils/format-content-type-path"
import { buildConfigError } from "../../config/build-config-error"
import { AREA_PATH } from "../../area/constants/config-path"
import { findAreaModel } from "../../area/model/find-area-model"
import { prepareAreaModel } from "../../area/model/prepare-area-model"
import type { RegistryAreaModel } from "../../area/types/area-model"
import { prepareBlock } from "../../block/prepare-block"
import { prepareCollection } from "../../collection/definition/prepare-collection"
import { prepareStoreQueries } from "../../collection/store/prepare-store-queries"
import type { RegistryBlock } from "../../block/types/block"
import type {
  PreparedCollection,
  RegistryCollection,
} from "../../collection/types/collection"
import type { RegistryField } from "../../field/types/field"
import { isMediaField } from "../../field/utils/is-media-field"
import { prepareMedia } from "../../media/prepare-media"
import type { RegistryMedia } from "../../media/types/media"
import { formatWordList } from "../../../shared/message/format-word-list"
import { prepareRoutes } from "../routes/prepare-routes"
import { validateContentTypeSlug } from "../slug/validate-content-type-slug"
import { prepareConfigContext } from "./prepare-config-context"
import { validateTableNames } from "./validate-table-names"
import type { Config } from "../../config/types/config"
import type { Registry } from "../types/registry"

/**
 * Checks that every registered model has an id prefix, and that no two share one, since the write
 * generates ids by prefix.
 *
 * @param area - The area model, `undefined` for a config without one.
 * @param collections - The collections built so far.
 * @param blocks - The block types built so far.
 * @throws At the first model without a prefix, or with one another model uses.
 */
const validateIdPrefixes = (
  area: RegistryAreaModel | undefined,
  collections: Record<string, RegistryCollection>,
  blocks: Record<string, RegistryBlock>
): void => {
  const models = [
    ...(area ? [{ path: AREA_PATH, ...area }] : []),
    ...Object.values(collections).map(({ slug, key, idPrefix }) => ({
      path: formatContentTypePath("collection", slug),
      key,
      idPrefix,
    })),
    ...Object.values(blocks).map(({ slug, key, idPrefix }) => ({
      path: formatContentTypePath("block", slug),
      key,
      idPrefix,
    })),
  ]
  const pathByPrefix = new Map<string, string>()

  for (const { path, key, idPrefix } of models) {
    const existing = pathByPrefix.get(idPrefix)

    if (!idPrefix) {
      throw buildConfigError(`${path}: the id of ${key} needs a prefix`)
    }

    if (existing) {
      throw buildConfigError(
        `${path}: id prefix "${idPrefix}" is already used by ${existing}`
      )
    }

    pathByPrefix.set(idPrefix, path)
  }
}

/**
 * Checks every media field against the config's provider: there must be one, and it must read back
 * what the field stores.
 *
 * @param models - Each collection's and block's fields, with where its config sits.
 * @param media - The registry's media, if the config has one.
 * @throws At the first media field without a provider, or storing what the provider cannot read.
 */
const validateMediaProviderFields = (
  models: { path: string; fields: RegistryField[] }[],
  media: RegistryMedia | undefined
): void => {
  for (const { path, fields } of models) {
    for (const field of fields) {
      if (!isMediaField(field)) {
        continue
      }

      if (!media) {
        throw buildConfigError(
          `${path}: media "${field.name}" needs media.provider in the config`
        )
      }

      if (!media.stores.includes(field.stores!)) {
        const stores = formatWordList(
          media.stores.map((store) => `"${store}"`),
          "and"
        )

        throw buildConfigError(
          `${path}: media "${field.name}" stores "${field.stores}", but the media provider "${media.identifier}" stores only ${stores}`
        )
      }
    }
  }
}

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
    maxDepth: context.maxDepth,
    media,
    translationNs: context.translationNs,
  })
}
