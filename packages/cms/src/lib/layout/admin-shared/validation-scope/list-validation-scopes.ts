import { ValidationScopeMode } from "../../../config/admin-shared"
import type { RegistryLayoutSection } from "../types/layout-section"
import type { ValidationScope } from "../types/validation-scope"
import { pushScopeNames } from "./utils/push-scope-names"

/**
 * Lists a collection's validation scopes: one per section, or one of the whole document. A section's scope
 * leaves out the tabs, collapsibles and groups that are scopes of their own. An area belongs to its section's
 * scope. A slug is a scope of its own wherever the form shows it. The server fills it from a field that may
 * be in another part, and neither may make the fields around the other required.
 *
 * @param sections - The collection's sections, checked, with every field and area in one of them.
 * @param mode - What the collection checks together.
 * @param fields - The names the scopes depend on, none when left out. `slugs` are the slug fields.
 * `requiredColumns` are the fields whose column the model requires, which keep a part from being left empty.
 * @returns The scopes, each with a name at least.
 */
export const listValidationScopes = (
  sections: Pick<RegistryLayoutSection, "fields" | "areas">[],
  mode: ValidationScopeMode,
  {
    slugs = [],
    requiredColumns = [],
  }: { slugs?: string[]; requiredColumns?: string[] } = {}
): ValidationScope[] => {
  const scopes: ValidationScope[] = []

  for (const { fields, areas = [] } of sections) {
    const sectionScope: ValidationScope = { names: [] }
    scopes.push(sectionScope)
    pushScopeNames(fields, sectionScope, scopes)
    sectionScope.names.push(...areas)
  }

  if (mode === ValidationScopeMode.DOCUMENT) {
    return [{ names: scopes.flatMap(({ names }) => names) }]
  }

  const scopesWithoutSlugs = scopes
    .map(({ names, optional }) => ({
      names: names.filter((name) => !slugs.includes(name)),
      optional,
    }))
    .filter(({ names }) => names.length)
    .map(({ names, optional }) =>
      optional && !names.some((name) => requiredColumns.includes(name))
        ? { names, optional }
        : { names }
    )

  return [...scopesWithoutSlugs, ...slugs.map((slug) => ({ names: [slug] }))]
}
