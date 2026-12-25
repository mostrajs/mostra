import { DEFAULT_FEATURES } from "../../../shared/rich-text/features/constants/default-features"
import { DEFAULT_LINK_POLICY } from "../../../shared/sanitize/constants/link-policy"
import type { Config, ConfigContext, FieldDefaults } from "../../config"
import { prepareLinkPolicy, prepareRichTextFeatures } from "../../field"
import { prepareDefaultLocale } from "./prepare-default-locale"
import { prepareMaxDepth } from "./prepare-max-depth"
import { validateTranslationNs } from "./validate-translation-ns"

/**
 * Resolves what every field of the config falls back to.
 *
 * @param config - The project's CMS config.
 * @returns The link policy and the rich text features.
 * @throws When the config's `linkPolicy` or `richText.features` is invalid.
 */
const prepareFieldDefaults = (config: Config): FieldDefaults => ({
  linkPolicy: prepareLinkPolicy(
    config.linkPolicy,
    DEFAULT_LINK_POLICY,
    "config"
  ),
  richTextFeatures: prepareRichTextFeatures(
    config.richText?.features,
    { defaultFeatures: DEFAULT_FEATURES },
    DEFAULT_FEATURES,
    "config: richText"
  ),
})

/**
 * Builds the values every block type and collection of the config reads, once, before any of them is
 * prepared.
 *
 * @param config - The project's CMS config.
 * @returns The context.
 * @throws At the first invalid value: the link policy, the rich text features, `maxDepth`,
 * `localization.defaultLocale`, then `admin.translationNs`.
 */
export const prepareConfigContext = (config: Config): ConfigContext => {
  const fieldDefaults = prepareFieldDefaults(config)
  const maxDepth = prepareMaxDepth(config.maxDepth)
  const defaultLocale = prepareDefaultLocale(config.localization)
  const translationNs = validateTranslationNs(config.admin?.translationNs)

  return {
    blocks: config.blocks ?? [],
    collections: config.collections,
    fieldDefaults,
    maxDepth,
    defaultLocale,
    translationNs,
  }
}
