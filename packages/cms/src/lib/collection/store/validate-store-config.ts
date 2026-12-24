import {
  type CollectionStoreConfig,
  buildConfigError,
  isPositiveWholeNumber,
} from "../../config"
import type { RegistryArea } from "../../area"
import { STORE_PAGE_SIZE_MAX } from "../constants/store-query"

/**
 * Checks a collection's `store` config against what the store may answer.
 *
 * @param storeConfig - The collection's `store` config.
 * @param allowed - What a client may select.
 * @param areas - The collection's areas.
 * @param path - Where the config sits, for error messages.
 * @throws At the first default that is not public, an area or a path in one among a list's defaults,
 * or a page size outside 1 to 100.
 */
export const validateStoreConfig = (
  storeConfig: CollectionStoreConfig,
  allowed: string[],
  areas: RegistryArea[],
  path: string
): void => {
  for (const [route, routeConfig] of Object.entries(storeConfig)) {
    for (const defaultPath of routeConfig?.defaults ?? []) {
      if (!allowed.includes(String(defaultPath))) {
        throw buildConfigError(
          `${path}: store.${route}.defaults names "${String(defaultPath)}", which is not a public field`
        )
      }
    }
  }

  const areaDefault = (storeConfig.list?.defaults ?? []).find((defaultPath) =>
    areas.some(
      ({ name }) =>
        String(defaultPath) === name ||
        String(defaultPath).startsWith(`${name}.`)
    )
  )

  if (areaDefault !== undefined) {
    throw buildConfigError(
      `${path}: store.list.defaults names the area "${String(areaDefault)}", and a list carries no areas by default`
    )
  }

  const pageSize = storeConfig.list?.defaultLimit

  if (
    pageSize !== undefined &&
    !isPositiveWholeNumber(pageSize, STORE_PAGE_SIZE_MAX)
  ) {
    throw buildConfigError(
      `${path}: store.list.defaultLimit must be a whole number from 1 to ${STORE_PAGE_SIZE_MAX}`
    )
  }
}
