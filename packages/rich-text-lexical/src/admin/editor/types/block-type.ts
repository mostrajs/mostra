import type { RichTextHeadingLevel } from "../../../../../../../shared/rich-text/types/feature"
/** A block type the block type control sets: a paragraph, a heading level or a quote. */
export type RichTextBlockType = "paragraph" | RichTextHeadingLevel | "quote"

/** The block the selection sits in: one the block type control sets, or a list, which the list control sets. */
export type CurrentBlockType = RichTextBlockType | "list"
