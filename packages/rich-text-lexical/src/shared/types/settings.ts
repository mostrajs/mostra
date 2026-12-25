import type { ResolvedRichTextFeature } from "./feature"
/** What a rich text field allows: its features, each with its options. */
export type RichTextSettings = {
  features: readonly ResolvedRichTextFeature[]
}
