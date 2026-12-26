import type {
  ResolvedRichTextFeature,
  RichTextFeature,
} from "../../shared/types/feature"

/** What a function of `features` gets. */
export type RichTextFeaturesParams = {
  /**
   * The built-in features: every one but the horizontal rule and the Markdown view, with headings `h2` to `h4`
   * and links by the default link policy.
   */
  defaultFeatures: readonly ResolvedRichTextFeature[]
  /**
   * On a field, the features of the config's editor. They are the built-in ones when the config has no Lexical
   * editor, and in the config's own editor.
   */
  rootFeatures: readonly ResolvedRichTextFeature[]
}

/** The options of `lexicalEditor`. */
export type LexicalEditorOptions = {
  /**
   * The features the editor offers and a save accepts, written with the package's factories. A list replaces the
   * default. A function runs once per field, when Medusa starts, and returns the list. Of two features with one
   * key, the last wins. When left out, a field takes `rootFeatures`.
   *
   * @example
   * features: ({ rootFeatures }) => [...rootFeatures, HeadingFeature({ enabledHeadingSizes: ["h2"] })]
   */
  features?:
    | readonly RichTextFeature[]
    | ((params: RichTextFeaturesParams) => readonly RichTextFeature[])
}
