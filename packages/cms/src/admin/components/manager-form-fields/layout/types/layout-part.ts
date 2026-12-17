import type {
  LayoutCollapsibleConfig,
  LayoutGroupConfig,
  LayoutTabConfig,
} from "./layout-config"

/** A part of a layout under a label of its own: a tab, a collapsible or a group. */
export type LayoutPart =
  LayoutTabConfig | LayoutCollapsibleConfig | LayoutGroupConfig

/** What a form tells the toolkit about a part whose items are needed together. */
export type LayoutPartState = {
  /** The labels of the items to fill in once anything in the part is. The part's hint names them. */
  requiredLabels: string[]
  /** Whether something in the part is filled in and an item it needs is not. */
  isIncomplete: boolean
}

/**
 * A React hook of the form that describes a part as it is now. It gives `undefined` for a part that shows
 * neither a hint nor a mark. A component that calls it renders again when the description changes.
 */
export type LayoutPartStateHook = (
  part: LayoutPart
) => LayoutPartState | undefined
