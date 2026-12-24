import { SCHEME_NAME_PATTERN, UNSAFE_SCHEMES } from "./constants/url"
import { LinkPolicy } from "./types/link-policy"

/**
 * Finds why a link policy cannot be used: a protocol that is not a lowercase scheme name, one that runs
 * code or embeds content, or no link allowed at all.
 *
 * @param policy - The policy.
 * @returns The reason, or nothing for a policy that fits.
 */
export const validateLinkPolicy = (policy: LinkPolicy): string | undefined => {
  for (const protocol of policy.protocols) {
    if (!SCHEME_NAME_PATTERN.test(protocol)) {
      return `"${protocol}" is not a lowercase scheme name, such as "https"`
    }

    if (UNSAFE_SCHEMES.includes(protocol)) {
      return `"${protocol}" can run code or embed content, so no link may use it`
    }
  }

  if (!policy.protocols.length && !policy.relative) {
    return "allows no link: list a protocol or set relative to true"
  }

  return undefined
}
