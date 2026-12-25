import type { PreparedCollection } from "../../collection"
import type { PlacedRoute } from "../admin-shared/types/route"

/** What walking the tree reads and adds to. */
export type RouteWalk = {
  /** Every collection, by slug. */
  collections: Record<string, PreparedCollection>
  /** The routes placed so far, in the tree's order. */
  placedRoutes: PlacedRoute[]
  /** The routes placed so far, by slug, which a slug once in the tree is checked against. */
  bySlug: Record<string, PlacedRoute>
}
