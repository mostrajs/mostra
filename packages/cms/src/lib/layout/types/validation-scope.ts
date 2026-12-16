/** The fields and areas a save checks together, once it changes one of them. A slug is alone in its own. */
export type ValidationScope = {
  /** The names of the fields, then of the areas. */
  names: string[]
  /**
   * `true` for a tab, a collapsible or a group with `validationScope`: a save may leave all of it empty,
   * its required fields included. Left out for a part that holds a field the model requires, as no row
   * can be written without it.
   */
  optional?: true
}
