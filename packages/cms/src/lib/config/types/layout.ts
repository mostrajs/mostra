import type { ConfigText } from "./text"
/** Fields side by side in the Admin's form; it stores nothing. */
export type LayoutRowConfig = {
  type: "row"
  /** At least two field names, in the order shown. */
  fields: string[]
}

/** Fields under one label in the Admin's form; it only groups them and stores nothing. */
export type LayoutGroupConfig<TText = ConfigText> = {
  type: "group"
  label: TText
  description?: TText
  /**
   * `true` makes the group a validation scope of its own: a save checks its fields together, apart from
   * the rest of the section, and takes them all empty or with every required one filled. Left out, they
   * are checked with what is around it. A block takes none.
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
  type: "component"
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
  type: "collapsible"
  label: TText
  description?: TText
  /** Closed when the form opens; open when left out. */
  initCollapsed?: boolean
  /**
   * `true` makes the collapsible a validation scope of its own: a save checks its fields together, apart from
   * the rest of the section, and takes them all empty or with every required one filled. Left out, they
   * are checked with what is around it. A block takes none.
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
   * `true` makes the tab a validation scope of its own: a save checks its fields together, apart from
   * the rest of the section, and takes them all empty or with every required one filled. Left out, they
   * are checked with what is around it. A block takes none.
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
  type: "tabs"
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
  /** The name the section goes by, unique among the collection's sections. */
  key: string
  /**
   * The section's heading. A section without one draws its fields with no heading, such as the one
   * section of a small form; a singleton's sections need one, as it titles their card and drawer.
   */
  label?: TText
  description?: TText
  /** The fields of the section and the nodes that hold them, in the order shown. */
  fields: LayoutItemConfig<TText>[]
  /** The areas shown in the section after its fields; a section needs a field or an area. */
  areas?: string[]
  /** `main`, the form's main column, or `side`, the column beside it; `main` when left out. */
  position?: "main" | "side"
}

/** A section of a block's card, under the card's other fields: it holds fields only. */
export type LayoutBlockSectionConfig<TText = ConfigText> = Omit<
  LayoutSectionConfig<TText>,
  "key" | "areas" | "position" | "label"
> & { label: TText }
