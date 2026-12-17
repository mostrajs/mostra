import type { MediaProviderClass } from "../config/types/media"
import { PROVIDER_METHODS } from "./constants/provider-methods"
import { buildConfigError } from "../config/build-config-error"
import { MEDIA_PROVIDER_PATH } from "./constants/config-path"
import { MEDIA_STORES } from "../media-provider/constants/media-stores"

/**
 * Checks the config's media provider: a media provider class - one with `retrieve`, `upload`, `delete`
 * and `validateOptions` - with an `identifier` and `stores`, whose `validateOptions` takes the options.
 *
 * @param resolve - The config's `resolve`.
 * @param options - The config's `options`.
 * @returns The class.
 * @throws At the first problem, or with the message `validateOptions` threw.
 */
export const validateMediaProvider = (
  resolve: MediaProviderClass | undefined,
  options: Record<string, unknown>
): MediaProviderClass => {
  // Checked by shape, not `instanceof`: a second copy of the plugin, or a test's isolated modules,
  // brings its own AbstractMediaProvider.
  if (
    typeof resolve !== "function" ||
    PROVIDER_METHODS.some(
      (method) =>
        typeof (resolve.prototype as unknown as Record<string, unknown>)[
          method
        ] !== "function"
    ) ||
    typeof resolve.validateOptions !== "function"
  ) {
    throw buildConfigError(
      `${MEDIA_PROVIDER_PATH}: resolve must be a class extending AbstractMediaProvider`
    )
  }

  if (!resolve.identifier) {
    throw buildConfigError(
      `${MEDIA_PROVIDER_PATH}: the provider needs a static identifier`
    )
  }

  const stores = resolve.stores ?? []

  if (!stores.length || stores.some((store) => !MEDIA_STORES.includes(store))) {
    throw buildConfigError(
      `${MEDIA_PROVIDER_PATH}: ${resolve.identifier} needs static stores of "id", "url" or both`
    )
  }

  try {
    resolve.validateOptions(options)
  } catch (error) {
    throw buildConfigError(
      `${MEDIA_PROVIDER_PATH}: ${(error as Error).message}`
    )
  }

  return resolve
}
