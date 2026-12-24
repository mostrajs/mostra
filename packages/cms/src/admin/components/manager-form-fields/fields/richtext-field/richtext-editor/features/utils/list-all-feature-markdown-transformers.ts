import type { Transformer } from "@lexical/markdown"
import type {
  ResolvedRichTextFeature,
  RichTextFeatureKey,
} from "../../../../../../../../shared/rich-text/types/feature"
import { WIDEST_FEATURE_PROPS } from "../constants/widest-feature-props"
import { EDITOR_FEATURES } from "../editor-features"
import { listFeatureMarkdownTransformers } from "./list-feature-markdown-transformers"

/**
 * Lists the Markdown of every registered feature at its widest options, which the Markdown view writes
 * a document with: what the field lacks is written too, and read back as its Markdown text, so it stays
 * in sight.
 *
 * @returns The transformers, for `$convertToMarkdownString`.
 */
export const listAllFeatureMarkdownTransformers = (): Transformer[] => {
  const keys = Object.keys(EDITOR_FEATURES) as RichTextFeatureKey[]
  const features = keys.map(
    (key) =>
      ({ key, props: WIDEST_FEATURE_PROPS[key] }) as ResolvedRichTextFeature
  )

  return listFeatureMarkdownTransformers({ features })
}
