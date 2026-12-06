/** A published document as the store answers it. */
export type StoreDocument = {
  id: string
  [column: string]: unknown
}
