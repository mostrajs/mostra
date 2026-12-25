import { formatWordList } from "../message/format-word-list"
import { findUrlScheme } from "./find-url-scheme"
import { hasControlCharacters } from "./has-control-characters"
import type { LinkPolicy } from "./types/link-policy"
import { HOST_PATTERN, HOST_SCHEMES } from "./constants/url"

/**
 * Formats the forms of link a policy allows, for the message of a refused one.
 *
 * @param policy - The policy.
 * @returns The message.
 */
const formatPolicyMessage = ({ protocols, relative }: LinkPolicy): string => {
  const forms = [
    ...protocols.map((protocol) =>
      HOST_SCHEMES.includes(protocol) ? `${protocol}://` : `${protocol}:`
    ),
    ...(relative ? ["/"] : []),
  ]
  return `Use a link starting with ${formatWordList(forms, "or")}`
}

/**
 * Checks a link against a policy, as it is: nothing is trimmed or decoded. A relative link starts with
 * `/`, `#` or `?`, never `//`; an absolute one has a scheme the policy lists, compared case-insensitively,
 * and something after it - for `http` and `https`, a host after `//`. A link with a space, a backslash or
 * a control character is refused.
 *
 * @param url - The link.
 * @param policy - The links its field takes.
 * @returns `true` for a link the policy allows, otherwise the message naming the forms it allows.
 */
export const validateUrl = (url: string, policy: LinkPolicy): true | string => {
  const refusalMessage = formatPolicyMessage(policy)

  // A browser reads `\` as `/`, so `/\evil.example` would leave the site as `//evil.example` does.
  if (
    !url ||
    /[\s\\]/.test(url) ||
    hasControlCharacters(url, { multiline: false })
  ) {
    return refusalMessage
  }

  if (/^[/#?]/.test(url)) {
    return policy.relative && !url.startsWith("//") ? true : refusalMessage
  }

  const scheme = findUrlScheme(url)

  if (!scheme || !policy.protocols.includes(scheme)) {
    return refusalMessage
  }

  const afterScheme = url.slice(scheme.length + 1)

  if (HOST_SCHEMES.includes(scheme)) {
    return HOST_PATTERN.test(afterScheme) ? true : refusalMessage
  }

  return afterScheme ? true : refusalMessage
}
