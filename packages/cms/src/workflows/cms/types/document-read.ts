/** How a step reads documents: through the cache or not, in which language, and which fields. */
export type CmsDocumentReadOptions = {
  /**
   * Read through the Caching Module; `false` by default. Only the store's reads set it: the Admin and a
   * write read the database.
   */
  cache?: boolean
  /**
   * The language of a store's read, in any case: `buildDocumentGraphOptions` spells it as Medusa does. Query
   * lays the translations in it over the base values of the document, its blocks and its related documents.
   * The Admin and a write leave it out and read the base values.
   */
  locale?: string
  /**
   * The store's selection, the fields Medusa resolved for the request: only the columns, areas, block
   * types and block fields they name are read. The Admin and a write leave it out, and the step reads what
   * it reads by default.
   */
  fields?: string[]
}
