import type { AnyLexicalExtensionArgument } from "lexical"
import type { RichTextSettings } from "../../../../../../../../shared/rich-text/types/settings"
import { listFeatureMarkdown } from "./list-feature-markdown"
import { listFieldFeatureParts } from "./list-field-feature-parts"

/**
 * Lists the Lexical extensions the field's features add to the editor's core, each built with its
 * feature's options and the Markdown of the field's features.
 *
 * @param settings - The field's features.
 * @returns The extensions, after the core's in the editor's dependencies.
 */
export const listFeatureExtensions = (
  settings: RichTextSettings
): AnyLexicalExtensionArgument[] => {
  const markdown = listFeatureMarkdown(settings)

  return listFieldFeatureParts(settings, (feature, context) =>
    feature.extensions?.({ ...context, markdown })
  )
}
