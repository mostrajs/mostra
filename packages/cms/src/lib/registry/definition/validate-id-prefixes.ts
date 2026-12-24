import { AREA_PATH, type RegistryAreaModel } from "../../area"
import { buildConfigError, formatContentTypePath } from "../../config"
import type { RegistryBlock } from "../../block"
import type { RegistryCollection } from "../../collection"

/**
 * Checks that every registered model has an id prefix, and that no two share one, since the write
 * generates ids by prefix.
 *
 * @param areaModel - The area model, `undefined` for a config without one.
 * @param collections - The collections built so far.
 * @param blocks - The block types built so far.
 * @throws At the first model without a prefix, or with one another model uses.
 */
export const validateIdPrefixes = (
  areaModel: RegistryAreaModel | undefined,
  collections: Record<string, RegistryCollection>,
  blocks: Record<string, RegistryBlock>
): void => {
  const models = [
    ...(areaModel ? [{ path: AREA_PATH, ...areaModel }] : []),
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
    const existingPath = pathByPrefix.get(idPrefix)

    if (!idPrefix) {
      throw buildConfigError(`${path}: the id of ${key} needs a prefix`)
    }

    if (existingPath) {
      throw buildConfigError(
        `${path}: id prefix "${idPrefix}" is already used by ${existingPath}`
      )
    }

    pathByPrefix.set(idPrefix, path)
  }
}
