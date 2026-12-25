import { type LinkPolicy, validateLinkPolicy } from "@mostrajs/cms/shared"

/**
 * Checks a resolved link policy: `protocols` a list of safe scheme names, `relative` true or false, and some
 * link allowed.
 *
 * @param policy - The policy, with every key set.
 * @param place - The feature, for error messages.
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
    throw new Error(
      `${place}: linkPolicy takes "protocols" as a list and "relative" as true or false`
    )
  }

  const problem = validateLinkPolicy(policy)

  if (problem) {
    throw new Error(`${place}: linkPolicy ${problem}`)
  }
}
