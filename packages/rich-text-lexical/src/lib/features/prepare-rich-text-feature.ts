import type { ResolvedRichTextFeature } from "../../../shared/rich-text/types/feature"
import { validateFeature } from "./validate-feature"
import { prepareHeadingSizes } from "./prepare-heading-sizes"
import { prepareLinkPolicy } from "../link-policy/prepare-link-policy"
import type { LinkPolicy } from "../../../shared/sanitize/types/link-policy"
import { DEFAULT_LINK_POLICY } from "../../../shared/sanitize/constants/link-policy"

/**
 * Resolves one feature: a known key, props an object, and every option filled with the feature's own
 * default.
 *
 * @param feature - The feature, as the config gives it.
 * @param path - Where the list sits, for error messages.
 * @returns The feature, resolved.
 * @throws When the key is not a built-in feature's, its props are not an object, or an option cannot
 * be used.
 */
export const prepareRichTextFeature = (
  feature: unknown,
  path: string
): ResolvedRichTextFeature => {
  const { key, props, where } = validateFeature(feature, path)

  switch (key) {
    case "heading":
      return {
        key,
        props: {
          enabledHeadingSizes: prepareHeadingSizes(
            props.enabledHeadingSizes,
            where
          ),
        },
      }
    case "link":
      return {
        key,
        props: {
          linkPolicy: prepareLinkPolicy(
            props.linkPolicy as Partial<LinkPolicy> | undefined,
            DEFAULT_LINK_POLICY,
            where
          ),
        },
      }
    default:
      return { key, props: {} }
  }
}
