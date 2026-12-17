import type { CollectionStoreConfig } from "../../config/types/collection"
import type { RegistryArea } from "../../area/types/area"
import { buildConfigError } from "../../config/build-config-error"
import { isPositiveWholeNumber } from "../../config/utils/is-positive-whole-number"
import { STORE_PAGE_SIZE_MAX } from "../constants/store-query"

/**
 * Checks a collection's `store` config against what the store may answer.
 *
 * @param config - The collection's `store` config.
 * @param allowed - What a client may select.
 * @param areas - The collection's areas.
 * @param path - Where the config sits, for error messages.
 * @throws At the first default that is not public, an area or a path in one among a list's defaults,
 * or a page size outside 1 to 100.
 */
export const validateStoreConfig = (
  config: CollectionStoreConfig,
  allowed: string[],
  areas: RegistryArea[],
  path: string
): void => {
  for (const [route, routeConfig] of Object.entries(config)) {
    for (const field of routeConfig?.defaults ?? []) {
      if (!allowed.includes(String(field))) {
        throw buildConfigError(
          `${path}: store.${route}.defaults names "${String(field)}", which is not a public field`
        )
      }
    }
  }

  const listArea = (config.list?.defaults ?? []).find((field) =>
    areas.some(
      ({ name }) =>
        String(field) === name || String(field).startsWith(`${name}.`)
    )
  )

  if (listArea !== undefined) {
    throw buildConfigError(
      `${path}: store.list.defaults names the area "${String(listArea)}", and a list carries no areas by default`
    )
  }

  const pageSize = config.list?.defaultLimit

  if (
    pageSize !== undefined &&
    !isPositiveWholeNumber(pageSize, STORE_PAGE_SIZE_MAX)
  ) {
    throw buildConfigError(
      `${path}: store.list.defaultLimit must be a whole number from 1 to ${STORE_PAGE_SIZE_MAX}`
    )
  }
}
