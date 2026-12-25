import type { LinkPolicy } from "../../sanitize/types/link-policy"

/** A heading level a rich text field may offer. */
export type RichTextHeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6"

/** The props of a feature that takes no option. */
type NoProps = Record<string, never>

/** Per feature key, the options its factory takes; each left out takes the feature's own default. */
export type RichTextFeatureProps = {
  bold: NoProps
  italic: NoProps
  underline: NoProps
  strikethrough: NoProps
  inlineCode: NoProps
  subscript: NoProps
  superscript: NoProps
  heading: {
    /** The heading levels the field offers; `h1` to `h6` when left out. */
    enabledHeadingSizes?: RichTextHeadingLevel[]
  }
  unorderedList: NoProps
  orderedList: NoProps
  blockquote: NoProps
  horizontalRule: NoProps
  link: {
    /**
     * The links the field takes, each key replacing the default policy's - `http`, `https`, `mailto`,
     * `tel` and relative links. The config's `linkPolicy` is the `url` fields' and does not reach it.
     */
    linkPolicy?: Partial<LinkPolicy>
  }
  markdownShortcuts: NoProps
  fullScreen: NoProps
  dragHandle: NoProps
  markdownView: NoProps
}

/** Per feature key, its options as the registry resolves them, every one filled. */
export type ResolvedRichTextFeatureProps = {
  bold: NoProps
  italic: NoProps
  underline: NoProps
  strikethrough: NoProps
  inlineCode: NoProps
  subscript: NoProps
  superscript: NoProps
  heading: { enabledHeadingSizes: RichTextHeadingLevel[] }
  unorderedList: NoProps
  orderedList: NoProps
  blockquote: NoProps
  horizontalRule: NoProps
  link: { linkPolicy: LinkPolicy }
  markdownShortcuts: NoProps
  fullScreen: NoProps
  dragHandle: NoProps
  markdownView: NoProps
}

/** The key of a built-in rich text feature. */
export type RichTextFeatureKey = keyof RichTextFeatureProps

/** A feature of one key, as its factory returns it. */
export type RichTextFeatureOf<TKey extends RichTextFeatureKey> = {
  key: TKey
  props?: RichTextFeatureProps[TKey]
}

/** A feature of one key, its options resolved. */
type ResolvedRichTextFeatureOf<TKey extends RichTextFeatureKey> = {
  key: TKey
  props: ResolvedRichTextFeatureProps[TKey]
}

/**
 * A named part of the rich text editor and of the check of its documents, with its options, as a
 * factory such as `HeadingFeature({ enabledHeadingSizes: ["h2"] })` returns it.
 */
export type RichTextFeature = {
  [TKey in RichTextFeatureKey]: RichTextFeatureOf<TKey>
}[RichTextFeatureKey]

/** A rich text feature as the registry resolves it: every option filled. */
export type ResolvedRichTextFeature = {
  [TKey in RichTextFeatureKey]: ResolvedRichTextFeatureOf<TKey>
}[RichTextFeatureKey]
