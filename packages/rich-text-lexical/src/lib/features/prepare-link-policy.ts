import { DEFAULT_LINK_POLICY, type LinkPolicy } from "@mostrajs/cms/shared"
import { validateResolvedLinkPolicy } from "./validate-resolved-link-policy"

/**
 * Resolves the link feature's `linkPolicy`: each key it sets, the rest from the default policy.
 *
 * @param linkPolicy - The policy the feature was given, or nothing.
 * @param place - The feature, for error messages.
 * @returns The policy.
 * @throws When the policy lists something that is not a safe scheme name, or allows no link.
 */
export const prepareLinkPolicy = (
  linkPolicy: Partial<LinkPolicy> | undefined,
  place: string
): LinkPolicy => {
  const policy = {
    protocols: linkPolicy?.protocols ?? DEFAULT_LINK_POLICY.protocols,
    relative: linkPolicy?.relative ?? DEFAULT_LINK_POLICY.relative,
  }

  validateResolvedLinkPolicy(policy, place)

  return policy
}
