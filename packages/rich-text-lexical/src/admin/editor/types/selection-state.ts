import type { TextFormatKey } from "./text-format"
import type { CurrentBlockType } from "./block-type"
import { RichTextListType } from "../../../../../../../shared/rich-text/constants/list-type"
/** What the toolbar shows of the selection. */
export type SelectionState = {
  /** Per format feature, whether the selection has its format. */
  formats: Record<TextFormatKey, boolean>
  /** The block the selection starts in; `null` without a selection. */
  block: CurrentBlockType | null
  /** The kind of the list the selection sits in, the innermost one; `null` outside a list. */
  listType: RichTextListType | null
  /** The link the selection sits in; `null` outside a link. */
  link: { url: string; target: string | null } | null
  /** Whether the selection is a caret, which no link can be made from. */
  isCollapsed: boolean
}
