/** The model that ties a document's areas to their blocks, written through the generated methods of `key`. */
export type RegistryAreaModel = {
  key: string
  /** The prefix of the model's ids, unique across every registered model. */
  idPrefix: string
}

/** How a collection's documents reach their areas: through their `mostra_areas`, and back by the owner column. */
export type RegistryAreaLink = {
  /** The area model's column holding the document's id. */
  ownerColumn: string
}
