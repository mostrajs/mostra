import type { Transformer } from "@lexical/markdown"
import type {
  AnyLexicalExtensionArgument,
  EditorThemeClasses,
  Klass,
  AnyLexicalCommand,
  LexicalNode,
} from "lexical"
import type { ComponentType } from "react"
import type {
  ResolvedRichTextFeatureProps,
  RichTextFeatureKey,
} from "../../../../../../../../shared/rich-text/types/feature"
import type { RichTextSettings } from "../../../../../../../../shared/rich-text/types/settings"
import type { RichTextBlockType } from "../../types/block-type"
import type { EditorItem } from "../../types/editor-item"

/** What a feature's parts read in a field with the feature. */
export type EditorFeatureContext<TKey extends RichTextFeatureKey> = {
  /** The feature's own options, as the registry resolved them. */
  props: ResolvedRichTextFeatureProps[TKey]
  /** The field's features. */
  settings: RichTextSettings
}

/** What a feature's Lexical extensions read: its context, and the Markdown transformers of the field's features. */
export type EditorFeatureExtensionContext<TKey extends RichTextFeatureKey> =
  EditorFeatureContext<TKey> & {
    markdownTransformers: Transformer[]
  }

/** What a feature's React plugin gets. */
export type EditorPluginProps = {
  /** The element around the editable area, where a plugin places what it draws. */
  anchorElem: HTMLElement
}

/**
 * A feature's part of the editor, the Admin's counterpart of its `FEATURE_DEFINITIONS` entry. The
 * editor, the toolbar, the guard and the Markdown view gather what the features bring and name none of
 * them.
 *
 * Two kinds of parts. `nodes`, `theme`, `styles`, `items` and `refusedCommands` count for every
 * registered feature, in any field, so a stored document always loads, shows and can be cleaned up.
 * The others count only in a field with the feature.
 */
export type EditorFeature<
  TKey extends RichTextFeatureKey = RichTextFeatureKey,
> = {
  key: TKey

  /** Nodes the editor registers, such as `AutoLinkNode` for the link. */
  nodes?: Klass<LexicalNode>[]
  /** Theme classes, merged into the editor's theme. */
  theme?: EditorThemeClasses
  /** CSS rules of the plugin's own theme classes, where the dashboard holds none. */
  styles?: string[]
  /** Items of the toolbar, shown in a field with the feature, or where their `isInSelection` holds. */
  items?: EditorItem[]
  /** Commands the guard refuses in a field without the feature, such as `INSERT_ORDERED_LIST_COMMAND`. */
  refusedCommands?: AnyLexicalCommand[]

  /**
   * Lists the Lexical extensions the feature adds to the editor's own, which `configExtension` merges
   * into theirs.
   *
   * @param context - The feature's options, the field's features and their Markdown.
   * @returns The extensions.
   */
  extensions?: (
    context: EditorFeatureExtensionContext<TKey>
  ) => AnyLexicalExtensionArgument[]
  /**
   * Lists the block types the feature adds to the block type menu.
   *
   * @param props - The feature's options.
   * @returns The block types.
   */
  blockTypes?: (
    props: ResolvedRichTextFeatureProps[TKey]
  ) => RichTextBlockType[]
  /**
   * Lists the Markdown the feature reads, in the order Lexical tries it.
   *
   * @param context - The feature's options and the field's features.
   * @returns The transformers.
   */
  markdownTransformers?: (context: EditorFeatureContext<TKey>) => Transformer[]
  /** React plugins the editor renders beside the editable area, in an enabled field. */
  plugins?: ComponentType<EditorPluginProps>[]
  /** Classes the editable area takes in an enabled field, such as room for a plugin. */
  editableClassName?: string
}
