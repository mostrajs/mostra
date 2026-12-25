import type { ConfigText } from "./text"
import type { TableConfig } from "./table"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"
/**
 * A collection on a route's page, with its place there: a list as its table, its heading and its
 * settings, the collection's `admin.table` keys, given here for this page; a singleton as its sections,
 * in their own columns, so it takes neither `position`, a heading nor table settings.
 *
 * @example
 * { collection: "page_settings_segment", key: "homepages", pageSize: 20 }
 */
export type RouteEntryConfig<TText = ConfigText> = Partial<
  TableConfig<TText>
> & {
  collection: string
  /**
   * The entry's name on the page, its table's address `/cms/<route>/tables/<key>`: the collection's
   * slug when left out, unique among the page's tables.
   */
  key?: string
  /** A list's column: `main`, by default, or `side`. */
  position?: `${ColumnPosition}`
  /** A list's table heading on the page; its collection's plural label when left out. */
  label?: TText
  /** A list's table description on the page; its collection's description when left out. */
  description?: TText
}

/** A collection on a route's page: its slug, or its place and table there. */
export type RouteEntry = string | RouteEntryConfig

/**
 * A page of the Admin, a node of `admin.routes`: the `collections` its page shows, each drawn as its kind
 * does, a list as its table and a singleton as its sections, each on one route at most. Its name is its
 * `label`, which a route of several collections needs and a route of one takes from its collection's
 * page label when left out.
 *
 * @example
 * { slug: "pages", collections: ["page"] }
 *
 * @example
 * {
 *   slug: "site",
 *   label: "Site",
 *   collections: ["page_settings", { collection: "page_settings_segment", pageSize: 20 }],
 * }
 */
export type Route = {
  /**
   * The page's address, `/cms/<slug>`, its documents at `/cms/<slug>/<collection>/<id>`: snake_case,
   * unique among the routes.
   */
  slug: string
  /** The collections the page shows, in order: one at least. */
  collections: RouteEntry[]
  label?: ConfigText
  description?: ConfigText
  /**
   * Pages under this one, in this one's breadcrumbs' place: on a route of one list, buttons of its
   * table's header; on any other, a list under its collections.
   */
  children?: Route[]
}
