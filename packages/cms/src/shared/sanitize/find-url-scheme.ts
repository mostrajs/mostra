import { SCHEME } from "./constants/url"

/**
 * Finds a link's scheme, as it starts the link: nothing is trimmed or decoded, so a link that starts
 * with a space or a control character has none.
 *
 * @param url - The link.
 * @returns The scheme, lowercase and without `:`, or `undefined` for a link without one.
 */
export const findUrlScheme = (url: string): string | undefined =>
  SCHEME.exec(url)?.[1].toLowerCase()
