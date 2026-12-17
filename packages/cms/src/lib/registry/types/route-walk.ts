import type { PreparedCollection } from "../../collection/types/collection"
import type { PlacedRoute } from "./route"

/** What walking the tree reads and adds to. */
export type RouteWalk = {
  /** Every collection, by slug. */
  collections: Record<string, PreparedCollection>
  /** The routes placed so far, in the tree's order. */
  placed: PlacedRoute[]
  /** The routes placed so far, by slug, which a slug once in the tree is checked against. */
  bySlug: Record<string, PlacedRoute>
}
