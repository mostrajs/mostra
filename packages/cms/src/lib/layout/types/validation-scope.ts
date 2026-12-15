/** The fields and areas a save checks together, once it changes one of them. */
export type ValidationScope = {
  /** The names of the fields, then of the areas. */
  names: string[]
}
