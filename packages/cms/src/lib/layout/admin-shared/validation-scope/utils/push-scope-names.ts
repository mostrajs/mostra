import type {
  LayoutItemConfig,
  ClientText,
} from "../../../../config/admin-shared"
import type { ValidationScope } from "../../types/validation-scope"
import { LayoutNodeType } from "../../../../../shared/layout/constants/layout-node-type"

/**
 * Puts each field name of a layout into the scope of the nearest part around it that has one.
 *
 * @param layoutItems - What a section or a node lays out.
 * @param scope - The scope around the items, which gets their names.
 * @param scopes - Every scope of the form, which gets those of the parts inside.
 */
export const pushScopeNames = (
  layoutItems: LayoutItemConfig<ClientText>[],
  scope: ValidationScope,
  scopes: ValidationScope[]
): void => {
  for (const item of layoutItems) {
    if (typeof item === "string") {
      scope.names.push(item)
      continue
    }

    if (item.type === LayoutNodeType.COMPONENT) {
      scope.names.push(...Object.values(item.fields))
      continue
    }

    if (item.type === LayoutNodeType.ROW) {
      scope.names.push(...item.fields)
      continue
    }

    for (const part of item.type === LayoutNodeType.TABS ? item.tabs : [item]) {
      if (!part.validationScope) {
        pushScopeNames(part.fields, scope, scopes)
        continue
      }

      const partScope: ValidationScope = { names: [], optional: true }
      scopes.push(partScope)
      pushScopeNames(part.fields, partScope, scopes)
    }
  }
}
