import type { Transformer } from "@lexical/markdown"
import type { RichTextSettings } from "../../../../../../../../shared/rich-text/types/settings"
import { listFieldFeatureParts } from "./list-field-feature-parts"

/**
 * Lists the Markdown a field's features read, in the registry's order. A feature the field lacks adds
 * none, and a heading only the levels the field offers.
 *
 * @param settings - The field's features.
 * @returns The transformers, for the Markdown view and, but for a link's, the shortcuts.
 */
export const listFeatureMarkdownTransformers = (
  settings: RichTextSettings
): Transformer[] =>
  listFieldFeatureParts(settings, (feature, context) =>
    feature.markdownTransformers?.(context)
  )
