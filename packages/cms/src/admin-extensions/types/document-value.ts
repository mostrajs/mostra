/** The document as a component reads it, shaped for components rather than as the form holds it. */
export type DocumentValue = {
  /**
   * The document's own fields, by name: the form's values, and the stored ones of the sections the form
   * does not show. The create form gives only the fields it shows.
   */
  fields: Record<string, unknown>
  /** Each area's blocks, in order. */
  areas: Record<string, BlockValue[]>
}

/** A block of the document as a component reads it. */
export type BlockValue = {
  /** The block type's slug. */
  type: string
  /** The fields its type lists, by name. */
  fields: Record<string, unknown>
  /** The block's areas, each under its name with its blocks in order. */
  areas: Record<string, BlockValue[]>
}
