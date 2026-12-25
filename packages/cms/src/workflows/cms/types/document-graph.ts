/** What a step hands `query.graph` to read documents. */
export type DocumentGraphConfig = {
  entity: string
  fields: string[]
  filters: Record<string, unknown>
  pagination?: { skip: number; take: number; order: Record<string, string> }
  context?: Record<string, unknown>
}
