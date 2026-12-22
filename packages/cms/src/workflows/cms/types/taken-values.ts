/** Per unique column, the values live documents already hold among those the document may take. */
export type TakenValues = Record<string, string[]>

/** Whether a value of a unique column is taken, as `check-cms-taken-value` answers it. */
export type CheckCmsTakenValueOutput = {
  taken: boolean
  /** The first free `-<n>` form of the value; only when the value is taken. */
  suggestion?: string
}
