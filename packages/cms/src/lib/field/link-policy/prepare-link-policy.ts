import { type LinkPolicy } from "../../../shared/sanitize/types/link-policy"
import { validateResolvedLinkPolicy } from "./validate-resolved-link-policy"

/**
 * Resolves a config's `linkPolicy`: each key it sets over the fallback's, the rest the fallback's.
 *
 * @param linkPolicy - The `linkPolicy` of the config or of a field; nothing to take the fallback whole.
 * @param fallback - The policy it falls back to.
 * @param path - Where the `linkPolicy` sits, for error messages.
 * @returns The policy.
 * @throws When the policy lists something that is not a safe scheme name, or allows no link.
 */
export const prepareLinkPolicy = (
  linkPolicy: Partial<LinkPolicy> | undefined,
  fallback: LinkPolicy,
  path: string
): LinkPolicy => {
  const policy = {
    protocols: linkPolicy?.protocols ?? fallback.protocols,
    relative: linkPolicy?.relative ?? fallback.relative,
  }

  validateResolvedLinkPolicy(policy, path)

  return policy
}
