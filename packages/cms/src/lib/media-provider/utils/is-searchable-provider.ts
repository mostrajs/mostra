import type { AbstractMediaProvider } from "../admin-shared/abstract-media-provider"

/**
 * Tells whether a media provider can be searched, which it can when it implements `list`.
 *
 * @param provider - The provider.
 * @returns Whether it has a `list` method.
 */
export const isSearchableProvider = (
  provider: AbstractMediaProvider
): boolean => typeof provider.list === "function"
