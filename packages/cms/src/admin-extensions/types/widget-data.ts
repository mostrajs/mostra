/** What a widget in `cms.route.details` or `cms.route.details.side` gets as its `data`. */
export type RouteWidgetData = {
  /** The route; every route's page shares the zones, so a widget checks `slug`. */
  route: { slug: string; label: string }
  /** The collections the page shows, in its order. */
  collections: {
    slug: string
    labels: { singular: string; plural: string }
    singleton: boolean
    /** A singleton's document's columns, `null` before its first save; none for a list. */
    document?: { id: string; [column: string]: unknown } | null
  }[]
}

/** What a widget in `cms.document.details` or `cms.document.details.side` gets as its `data`. */
export type DocumentWidgetData = {
  /** The document's collection; every document's page shares the zones, so a widget checks `slug`. */
  collection: { slug: string; labels: { singular: string; plural: string } }
  /** The document's columns, as its page read them: its row, what is published. */
  document: { id: string; [column: string]: unknown }
}
