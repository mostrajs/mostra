import type { ResolvedRichTextFeature } from "../../shared/types/feature"
import { validateFeature } from "./validate-feature"
import { prepareHeadingSizes } from "./prepare-heading-sizes"
import { prepareLinkPolicy } from "./prepare-link-policy"
import type { LinkPolicy } from "@mostrajs/cms/shared"

/**
 * Resolves one feature: a known key, props an object, and every option filled with the feature's own
 * default.
 *
 * @param feature - The feature, as the options give it.
 * @returns The feature, resolved.
 * @throws When the key is not a built-in feature's, its props are not an object, or an option cannot
 * be used.
 */
export const prepareRichTextFeature = (
  feature: unknown
): ResolvedRichTextFeature => {
  const { key, props, where } = validateFeature(feature)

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
            where
          ),
        },
      }
    default:
      return { key, props: {} }
  }
}
