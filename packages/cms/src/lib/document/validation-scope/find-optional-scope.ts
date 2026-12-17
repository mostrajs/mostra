import type { ValidationScope } from "../../layout/types/validation-scope"

/**
 * Finds the optional validation scope that has one of the names, which a save takes empty or complete.
 *
 * @param scopes - The document's validation scopes.
 * @param names - The names of fields or areas.
 * @returns The scope, or `undefined` when no optional one has any of them.
 */
export const findOptionalScope = (
  scopes: ValidationScope[],
  names: string[]
): ValidationScope | undefined =>
  scopes.find(
    (scope) =>
      scope.optional && names.some((name) => scope.names.includes(name))
  )
