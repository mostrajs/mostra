import { findUrlScheme } from "./find-url-scheme"
import { UNSAFE_SCHEMES } from "./constants/url"
import { validateUrl } from "./validate-url"

/**
 * Tells whether a stored link is safe to write into an `href`, whatever its field's policy: a renderer
 * does not know the policy, and a save already enforced it. A link is unsafe when its scheme runs code
 * or embeds content, or when it breaks the shape every policy shares - empty, with a space, a backslash
 * or a control character, or a relative link that leaves the site with `//`. Every other scheme, a
 * relative link and `#` are safe.
 *
 * @param url - The link, as stored.
 * @returns Whether the link may be written.
 */
export const isSafeLinkUrl = (url: string): boolean => {
  const scheme = findUrlScheme(url)

  if (scheme && UNSAFE_SCHEMES.includes(scheme)) {
    return false
  }

  // A policy that takes this link's own scheme, so only the shape every policy shares is checked.
  return (
    validateUrl(url, { protocols: scheme ? [scheme] : [], relative: true }) ===
    true
  )
}
