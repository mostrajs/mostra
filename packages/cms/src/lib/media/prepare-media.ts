import type { RegistryMediaProvider } from "./admin-shared/types/media"
import type { MediaConfig } from "../config"
import type { MediaReference } from "../media-provider"
import { validateMediaProvider } from "./validate-media-provider"

/**
 * Checks the config's media provider and records what the CMS needs of it: the class to create, its
 * options, and what its fields may store.
 *
 * @param media - The config's `media`.
 * @returns The registry's media, or none for a config without one.
 * @throws When `resolve` is not a media provider class - one with `retrieve`, `upload`, `delete` and
 * `validateOptions` - when it has no `identifier` or `stores`, or when its `validateOptions` refuses
 * the options.
 */
export const prepareMedia = (
  media: MediaConfig | undefined
): RegistryMediaProvider | undefined => {
  if (!media) {
    return undefined
  }

  const { resolve: given, options = {} } = media.provider ?? {}
  const resolve = validateMediaProvider(given, options)

  return {
    resolve,
    options,
    identifier: resolve.identifier,
    stores: resolve.stores as MediaReference[],
  }
}
