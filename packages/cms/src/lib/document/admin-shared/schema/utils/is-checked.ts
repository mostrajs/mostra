/**
 * Tells whether a name is one of those to check.
 *
 * @param checkedNames - The names to check, or `undefined` for every name.
 * @param name - The name of a field or an area.
 * @returns Whether it is checked.
 */
export const isChecked = (
  checkedNames: string[] | undefined,
  name: string
): boolean => !checkedNames || checkedNames.includes(name)
