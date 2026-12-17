/** What an action may name: the collections on a route, and the routes. */
export type ActionTargets = {
  /** The slugs of the collections on a route, whose page a `collection` button opens. */
  collections: string[]
  /** The slugs of every route, whose page a `route` button opens. */
  routes: string[]
}
