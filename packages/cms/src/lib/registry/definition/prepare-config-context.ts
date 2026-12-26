import { DEFAULT_LINK_POLICY } from "../../../shared/sanitize/constants/link-policy"
import type { Config, ConfigContext, FieldDefaults } from "../../config"
import { prepareLinkPolicy, prepareRichTextEditor } from "../../field"
import { prepareDefaultLocale } from "./prepare-default-locale"
import { prepareMaxDepth } from "./prepare-max-depth"
import { validateTranslationNs } from "./validate-translation-ns"

/**
 * Resolves what every field of the config falls back to.
 *
 * @param config - The project's CMS config.
 * @returns The link policy, and the rich text editor when the config has one.
 * @throws When the config's `linkPolicy` or `editor` is invalid.
 */
const prepareFieldDefaults = (config: Config): FieldDefaults => {
  const fieldDefaults: FieldDefaults = {
    linkPolicy: prepareLinkPolicy(
      config.linkPolicy,
      DEFAULT_LINK_POLICY,
      "config"
    ),
  }

  if (config.editor !== undefined) {
    fieldDefaults.richTextEditor = prepareRichTextEditor(
      config.editor,
      undefined,
      "config"
    )
  }

  return fieldDefaults
}

/**
 * Builds the values every block type and collection of the config reads, once, before any of them is
 * prepared.
 *
 * @param config - The project's CMS config.
 * @returns The context.
 * @throws At the first invalid value: the link policy, the rich text editor, `maxDepth`,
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
