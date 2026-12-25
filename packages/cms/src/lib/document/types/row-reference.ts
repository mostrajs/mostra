/** A row a translation names: the document, or one of its blocks at any depth. */
export type RowReference = {
  /** The row's id, a translation's `reference_id`. */
  id: string
  /** Its model as Medusa's Translation module names it, a translation's `reference`. */
  reference: string
}
