import type { RichTextNode } from "./document"
import type { RichTextTextFormatByKey } from "./text-format"
import type {
  ResolvedRichTextFeatureProps,
  RichTextFeatureKey,
} from "./feature"
/**
 * What the check of a document and the editor read for a feature's key: the nodes it registers, the
 * text format it adds, and the check of its own nodes against its options.
 */
export type RichTextFeatureDefinition<
  TKey extends RichTextFeatureKey = RichTextFeatureKey,
> = {
  key: TKey
  /** The node types it registers; none for a text format. */
  nodeTypes: string[]
  /**
   * Whether a node of its types is its own; every one when left out. A `list` is the feature of its
   * `listType`.
   *
   * @param node - The node.
   * @returns Whether the feature owns it.
   */
  ownsNode?: (node: RichTextNode) => boolean
  /** The bit it sets in a text node's `format`, as Lexical numbers them. */
  formatBit?: number
  /** Lexical's name of the format it adds, which the editor toggles. Set together with `formatBit`. */
  textFormat?: TKey extends keyof RichTextTextFormatByKey
    ? RichTextTextFormatByKey[TKey]
    : never
  /** The message of a node of its own in a field without the feature. */
  notAllowedMessage?: string
  /**
   * Finds why the feature's options refuse a node of its own.
   *
   * @param node - The node.
   * @param props - The feature's resolved options.
   * @returns Why the node is refused; none for a node the feature takes.
   */
  findNodeErrors?: (
    node: RichTextNode,
    props: ResolvedRichTextFeatureProps[TKey]
  ) => string[]
}
