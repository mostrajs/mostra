/** A live row pointing at a document: its collection, the relationship field, and its own id. */
export type DocumentReference = {
  collection: string
  field: string
  id: string
}
