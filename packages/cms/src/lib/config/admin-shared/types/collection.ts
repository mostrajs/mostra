import type { QueryConfig } from "@medusajs/framework/types"
import type { DefaultsValue } from "./config-value"
import type { ConfigText } from "./text"
import type { ContentTypeConfig } from "./content-type"
import type { EditMode } from "../constants/edit-mode"
import type { ActionType } from "../constants/action-type"
import type { ValidationScopeMode } from "../constants/validation-scope-mode"
import type { LayoutSectionConfig } from "./layout"
import type { TableConfig } from "./table"
import type { AreaConfig } from "./area"
/**
 * A button in the header of a list collection's table: the dashboard's **Create**, the page of a
 * collection under its page label, or any Admin path under a label of the config's own.
 */
export type CollectionAction<TText = ConfigText> =
  | { type: ActionType.CREATE }
  | { type: ActionType.COLLECTION; collection: string }
  /** The page of a route, under the route's label. */
  | { type: ActionType.ROUTE; route: string }
  | {
      type: ActionType.LINK
      /** A text of the config. */
      label: TText
      /** An Admin path, starting with `/`. */
      to: string
    }

/**
 * A collection's store routes, in the shape of Medusa's `QueryConfig`, as its own
 * `listProductQueryConfig` and `retrieveProductQueryConfig` are. What a client may select, `allowed`, is
 * not set here: it is every field without `store: { hidden: true }`, with the areas.
 */
export type CollectionStoreConfig = {
  /**
   * The list route. `defaults` are the fields it answers without `fields`, every public field but the
   * areas when left out, and never an area; `defaultLimit` its page size, 20 when left
   * out and at most 100.
   */
  list?: Pick<
    QueryConfig<unknown>,
    "defaults" | "defaultLimit" | "storeRelationsLimit"
  >
  /**
   * The id and slug routes. `defaults` are the fields one document answers without `fields`, every
   * public field and area when left out.
   */
  retrieve?: Pick<QueryConfig<unknown>, "defaults" | "storeRelationsLimit">
}

export type CollectionConfig = ContentTypeConfig & {
  /**
   * `true` turns drafts and versions on: a save keeps a draft and records a version, and **Publish**
   * makes it live. Left out, or `false`, a document is published when created and a save is live at
   * once, with no version recorded.
   */
  drafts?: boolean
  /**
   * `true` keeps the collection to one document, which cannot be deleted. A singleton has no drafts.
   */
  singleton?: true
  /**
   * What a save checks together: the required fields and the areas of each validation scope it changes.
   * `SECTION`, the default, makes every section a scope, without the tabs, collapsibles and groups
   * that set `validationScope: true`, each of which passes empty or complete. A slug is a scope of its own
   * in any of them, so it requires nothing around it. `DOCUMENT` makes the whole document one scope, so
   * every save needs all of it. A publish and the create of a list's document check the whole document either
   * way.
   *
   * @example
   * validationScope: ValidationScopeMode.DOCUMENT
   */
  validationScope?: ValidationScopeMode
  /** `false` keeps the collection out of the store API; an object sets its store routes. */
  store?: false | CollectionStoreConfig
  admin: {
    /**
     * The field a document is titled by: its page's heading, the breadcrumbs, a drawer, a picker and a
     * relation's cell. It adds no column; a table that wants it lists it.
     */
    useAsTitle?: string
    /**
     * The collection's documents table. When left out: the `useAsTitle` field, or the `id` without
     * one, the status for a collection with drafts, and `updated_at`. A singleton takes none.
     *
     * @example
     * table: {
     *   columns: [
     *     { field: "title" },
     *     { field: "category_id", label: "Category" },
     *     { system: "updated_at" },
     *   ],
     *   defaultSort: { column: "title", direction: "asc" },
     *   pageSize: 50,
     * }
     */
    table?: TableConfig
    /**
     * Where a document is edited. A list's rows open on `PAGE` by default, each document's own page. With
     * `DRAWER` they open over the table and are saved live, which takes no drafts and no areas. For a
     * singleton it is the mode of the sections that name no `edit` of their own. By default each opens in a
     * `DRAWER` from its card. With `PAGE` they are all together on the singleton's page, with one
     * **Save**. A section with areas never opens in a drawer: under `DRAWER` it opens on a page of its own.
     * A collection with `PAGE` needs a route in `admin.routes`, as its documents open a page of their own.
     *
     * @example
     * edit: EditMode.DRAWER
     */
    edit?: EditMode
    description?: ConfigText
    /**
     * The buttons in the header of the collection's table. A list replaces the defaults. A function of the
     * defaults runs once, when the CMS is first used. The defaults are a `route` button per child of its
     * route in `admin.routes`, in order, then `create`. A singleton takes none, as it has no table.
     *
     * @example
     * actions: ({ defaultActions }) => [
     *   ...defaultActions,
     *   { type: ActionType.LINK, label: "Import", to: "/import-pages" },
     * ]
     */
    actions?: DefaultsValue<CollectionAction[], "defaultActions">
    /**
     * The sections of the collection's form, at least one: every field and every area sits in exactly
     * one of them. A document's page draws a card per section under its header. A singleton draws a card
     * per section, each in its column, on the route that shows it, and each opens as its `edit` says.
     * Every section of a singleton needs a `label`, which titles it in either mode. Other collections'
     * tables stand on routes, `admin.routes`, not here.
     *
     * @example
     * sections: [
     *   { key: "content", label: "Content", fields: ["title", "slug"], areas: ["sections"] },
     *   { key: "seo", label: "SEO", fields: ["seo_title"], position: ColumnPosition.SIDE },
     * ]
     */
    sections: LayoutSectionConfig[]
  }
  areas?: Record<string, AreaConfig>
}
