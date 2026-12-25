import type { EditMode } from "../constants/edit-mode"
import type { ConfigText } from "./text"
import type { ColumnPosition } from "../../../../shared/layout/constants/column-position"
import type { LayoutNodeType } from "../../../../shared/layout/constants/layout-node-type"

/** Fields side by side in the Admin's form; it stores nothing. */
export type LayoutRowConfig = {
  type: `${LayoutNodeType.ROW}`
  /** At least two field names, in the order shown. */
  fields: string[]
}

/** Fields under one label in the Admin's form; it only groups them and stores nothing. */
export type LayoutGroupConfig<TText = ConfigText> = {
  type: `${LayoutNodeType.GROUP}`
  label: TText
  description?: TText
  /**
   * `true` makes the group a validation scope of its own. A save checks its fields together, apart from the
   * rest of the section. It takes them all empty or with every required one filled. A field with its
   * `defaultValue` counts as empty, and so does a switch that is off. Left out, they are checked with what is
   * around it. A block takes none.
   */
  validationScope?: true
  fields: (string | LayoutRowConfig | LayoutComponentConfig<TText>)[]
}

/**
 * Fields a host's component edits together in the Admin's form: the component registered with
 * `defineFieldComponent` under its name draws every input, label and error of the fields it owns,
 * and hands back one value per field, which a save checks by its type. It stores nothing itself.
 */
export type LayoutComponentConfig<TText = ConfigText> = {
  type: `${LayoutNodeType.COMPONENT}`
  /** The name the component is registered under. */
  component: string
  /**
   * The fields, neither a slug nor a media, each without a component of its own: a list, each handed
   * under its own name, or an object of the component's keys to field names, each handed under its key.
   */
  fields: string[] | Record<string, string>
  /** A header over a node of several fields, drawn as a group's; a node of one field shows the field's label. */
  label?: TText
  description?: TText
}

/** Fields under a header the editor opens and closes in the Admin's form; it stores nothing. */
export type LayoutCollapsibleConfig<TText = ConfigText> = {
  type: `${LayoutNodeType.COLLAPSIBLE}`
  label: TText
  description?: TText
  /** Closed when the form opens; open when left out. */
  initCollapsed?: boolean
  /**
   * `true` makes the collapsible a validation scope of its own. A save checks its fields together, apart from
   * the rest of the section. It takes them all empty or with every required one filled. A field with its
   * `defaultValue` counts as empty, and so does a switch that is off. Left out, they are checked with what is
   * around it. A block takes none.
   */
  validationScope?: true
  fields: (
    | string
    | LayoutGroupConfig<TText>
    | LayoutRowConfig
    | LayoutComponentConfig<TText>
  )[]
}

/** One tab of a section's tabs: the fields shown while it is open. */
export type LayoutTabConfig<TText = ConfigText> = {
  label: TText
  description?: TText
  /**
   * `true` makes the tab a validation scope of its own. A save checks its fields together, apart from the
   * rest of the section. It takes them all empty or with every required one filled. A field with its
   * `defaultValue` counts as empty, and so does a switch that is off. Left out, they are checked with what is
   * around it. A block takes none.
   */
  validationScope?: true
  fields: (
    | string
    | LayoutGroupConfig<TText>
    | LayoutRowConfig
    | LayoutCollapsibleConfig<TText>
    | LayoutComponentConfig<TText>
  )[]
}

/** Tabs inside a section, showing one tab's fields at a time; it stores nothing. */
export type LayoutTabsConfig<TText = ConfigText> = {
  type: `${LayoutNodeType.TABS}`
  /** At least two tabs, the first one open. */
  tabs: LayoutTabConfig<TText>[]
}

/** What a section lays out: a field's name, or a node holding names. */
export type LayoutItemConfig<TText = ConfigText> =
  | string
  | LayoutGroupConfig<TText>
  | LayoutRowConfig
  | LayoutCollapsibleConfig<TText>
  | LayoutTabsConfig<TText>
  | LayoutComponentConfig<TText>

/** A section of the Admin's form that lays the document's fields and areas out; it stores nothing. */
export type LayoutSectionConfig<TText = ConfigText> = {
  /**
   * The name the section goes by, unique among the collection's sections. A singleton's section has it
   * in its address, so it takes lowercase letters, digits, `_` and `-` only.
   */
  key: string
  /**
   * The section's heading. A section without one draws its fields with no heading, such as the one section of
   * a small form. A singleton's sections need one, as it titles their card and their form.
   */
  label?: TText
  description?: TText
  /** The fields of the section and the nodes that hold them, in the order shown. */
  fields: LayoutItemConfig<TText>[]
  /** The areas shown in the section after its fields; a section needs a field or an area. */
  areas?: string[]
  /** `main`, the form's main column, or `side`, the column beside it; `main` when left out. */
  position?: `${ColumnPosition}`
  /**
   * Where a singleton's section is edited, in place of the singleton's `admin.edit`: `drawer`, or
   * `page`, a page of its own with its own **Save**. Left out, the section takes `admin.edit`: its
   * drawer, or the singleton's page, which it shares with the other sections that leave it out. A section
   * with areas takes no `drawer`, and left out under a drawer it opens on a page of its own. A list's
   * section takes none, as a list's document is edited whole.
   *
   * @example
   * edit: "page"
   */
  edit?: `${EditMode}`
}

/** A section of a block's card, under the card's other fields: it holds fields only. */
export type LayoutBlockSectionConfig<TText = ConfigText> = Omit<
  LayoutSectionConfig<TText>,
  "key" | "areas" | "position" | "edit" | "label"
> & { label: TText }
