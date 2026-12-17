import type { ValidationScope } from "../../layout/types/validation-scope"

/**
 * Lists the fields and areas a change of some of them makes a save check. They are every name of each
 * validation scope that has one of the changed names.
 *
 * @param scopes - The collection's validation scopes.
 * @param names - The changed fields and areas. A name in no scope adds nothing.
 * @returns The names to check, empty when nothing changed.
 */
export const listCheckedNames = (
  scopes: ValidationScope[],
  names: string[]
): string[] =>
  scopes
    .filter((scope) => scope.names.some((name) => names.includes(name)))
    .flatMap((scope) => scope.names)
