import type { LayoutItemConfig } from "../../../config/types/layout"
import type { ClientText } from "../../../config/types/text"
import type { ValidationScope } from "../../types/validation-scope"

/**
 * Puts each field name of a layout into the scope of the nearest part around it that has one.
 *
 * @param items - What a section or a node lays out.
 * @param scope - The scope around the items, which gets their names.
 * @param scopes - Every scope of the form, which gets those of the parts inside.
 */
export const pushScopeNames = (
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
