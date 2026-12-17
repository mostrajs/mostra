import type { ValidationScopeMode } from "../../config/types/collection"
import type { LayoutItemConfig } from "../../config/types/layout"
import type { ClientText } from "../../config/types/text"
import type { RegistryLayoutSection } from "../types/layout-section"
import type { ValidationScope } from "../types/validation-scope"

/**
 * Puts each field name of a layout into the scope of the nearest part around it that has one.
 *
 * @param items - What a section or a node lays out.
 * @param scope - The scope around the items, which gets their names.
 * @param scopes - Every scope of the form, which gets those of the parts inside.
 */
const pushScopeNames = (
  items: LayoutItemConfig<ClientText>[],
  scope: ValidationScope,
  scopes: ValidationScope[]
): void => {
  for (const item of items) {
    if (typeof item === "string") {
      scope.names.push(item)
      continue
    }

    if (item.type === "component") {
      scope.names.push(...Object.values(item.fields))
      continue
    }

    if (item.type === "row") {
      scope.names.push(...item.fields)
      continue
    }

    for (const part of item.type === "tabs" ? item.tabs : [item]) {
      if (!part.validationScope) {
        pushScopeNames(part.fields, scope, scopes)
        continue
      }

      const own: ValidationScope = { names: [], optional: true }
      scopes.push(own)
      pushScopeNames(part.fields, own, scopes)
    }
  }
}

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
    const section: ValidationScope = { names: [] }
    scopes.push(section)
    pushScopeNames(fields, section, scopes)
    section.names.push(...areas)
  }

  if (mode === "document") {
    return [{ names: scopes.flatMap(({ names }) => names) }]
  }

  const parts = scopes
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

  return [...parts, ...slugs.map((slug) => ({ names: [slug] }))]
}
