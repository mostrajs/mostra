import type { LinkPolicy } from "../../../shared/sanitize/types/link-policy"
import { buildConfigError } from "../../config"
import { validateLinkPolicy } from "../../../shared/sanitize/validate-link-policy"

/**
 * Checks a resolved link policy: `protocols` a list of safe scheme names, `relative` true or false,
 * and some link allowed.
 *
 * @param policy - The policy, each key resolved over the fallback's.
 * @param place - Where the `linkPolicy` sits, for error messages.
 * @throws At the first problem.
 */
export const validateResolvedLinkPolicy = (
  policy: LinkPolicy,
  place: string
): void => {
  if (
    !Array.isArray(policy.protocols) ||
    typeof policy.relative !== "boolean"
  ) {
    throw buildConfigError(
      `${place}: linkPolicy takes "protocols" as a list and "relative" as true or false`
    )
  }

  const problem = validateLinkPolicy(policy)

  if (problem) {
    throw buildConfigError(`${place}: linkPolicy ${problem}`)
  }
}
