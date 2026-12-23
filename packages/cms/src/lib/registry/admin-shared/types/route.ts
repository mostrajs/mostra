import type {
  ClientText,
  TableConfig,
  Route,
  RouteEntryConfig,
} from "../../../config/admin-shared"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"

/** A collection on a route's page, resolved. */
export type RegistryRouteEntry<TText = ClientText> = {
  collection: string
  /** The entry's name on the page: its table's key for a list. */
  key: string
  /** A list's column; none for a singleton, whose sections keep their own. */
  position?: ColumnPosition
  /** A list's table heading on the page; its collection's plural label when left out. */
  label?: TText
  description?: TText
  /** A list's table: its `admin.table`, the entry's settings in place; none for a singleton. */
  table?: TableConfig<TText>
}

/** A page of the Admin, placed in the routes' tree. */
export type RegistryRoute<TText = ClientText> = {
  /** The page's address, `/cms/<slug>`. */
  slug: string
  /** The page's name: the route's `label`, or its one collection's page label. */
  label: TText
  description?: TText
  /** The collections the page shows, in order. */
  collections: RegistryRouteEntry<TText>[]
  /** The slug of the route whose page this one sits under; none at the top level. */
  parent?: string
  /** The slugs of the routes under this one, in order. */
  children: string[]
}

/** A route of the tree, with the slug of the route whose page its own sits under. */
export type PlacedRoute = {
  route: Route
  parent?: string
  /** The collections the route's page shows, each as an object, in order. */
  entries: RouteEntryConfig[]
}
