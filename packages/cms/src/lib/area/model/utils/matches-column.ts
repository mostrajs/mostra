/**
 * Tells whether a `CHECK` expression names a column as a whole word.
 *
 * @param expression - The expression.
 * @param column - The column name.
 * @returns Whether the expression names it.
 */
export const matchesColumn = (expression: string, column: string): boolean =>
  new RegExp(`\\b${column}\\b`).test(expression)
