import { DEFAULT_FEATURES } from "../../../shared/rich-text/features/constants/default-features"
import { DEFAULT_LINK_POLICY } from "../../../shared/sanitize/constants/link-policy"
import { buildConfigError } from "../../config/build-config-error"
import type { Config } from "../../config/types/config"
import { isPositiveWholeNumber } from "../../config/utils/is-positive-whole-number"
import { prepareLinkPolicy } from "../../field/link-policy/prepare-link-policy"
import { prepareRichTextFeatures } from "../../field/rich-text/prepare-rich-text-features"
import type { ConfigContext } from "../../config/types/config-context"
import type { FieldDefaults } from "../../config/types/field-defaults"
import { DEFAULT_MAX_DEPTH } from "../constants/max-depth"
import { RESERVED_TRANSLATION_NS } from "../constants/translation-namespaces"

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
 * Checks how deep a document's areas can nest: a positive whole number.
 *
 * @param depth - The depth, the default filled in.
 * @throws When it is not one.
 */
const validateMaxDepth = (depth: number): void => {
  if (!isPositiveWholeNumber(depth)) {
    throw buildConfigError(`maxDepth: needs a positive whole number`)
  }
}

/**
 * Resolves how deep a document's areas can nest.
 *
 * @param maxDepth - The config's `maxDepth`.
 * @returns The depth, 4 when left out.
 * @throws When it is not a positive whole number.
 */
const prepareMaxDepth = (maxDepth: number | undefined): number => {
  const depth = maxDepth ?? DEFAULT_MAX_DEPTH

  validateMaxDepth(depth)

  return depth
}

/**
 * Checks the namespace of the config's Admin texts.
 *
 * @param translationNs - The config's `admin.translationNs`.
 * @returns The namespace, or `undefined` when left out.
 * @throws When it is empty, Medusa's or one of the plugin's own.
 */
const validateTranslationNs = (
  translationNs: string | undefined
): string | undefined => {
  if (
    translationNs === "" ||
    (translationNs !== undefined &&
      RESERVED_TRANSLATION_NS.includes(translationNs))
  ) {
    throw buildConfigError(
      `admin: "translationNs" needs a namespace of the project's own, not "${translationNs}"`
    )
  }

  return translationNs
}

/**
 * Builds the values every block type and collection of the config reads, once, before any of them is
 * prepared.
 *
 * @param config - The project's CMS config.
 * @returns The context.
 * @throws At the first invalid value: the link policy, the rich text features, `maxDepth`, then
 * `admin.translationNs`.
 */
export const prepareConfigContext = (config: Config): ConfigContext => {
  const fieldDefaults = prepareFieldDefaults(config)
  const maxDepth = prepareMaxDepth(config.maxDepth)
  const translationNs = validateTranslationNs(config.admin?.translationNs)

  return {
    blocks: config.blocks ?? [],
    collections: config.collections,
    fieldDefaults,
    maxDepth,
    translationNs,
  }
}
