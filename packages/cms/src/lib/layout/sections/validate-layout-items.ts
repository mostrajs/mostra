import {
  type LayoutItemConfig,
  type LayoutTabConfig,
  type ClientText,
  buildConfigError,
  describeText,
} from "../../config"
import type { LayoutContainer } from "../types/layout-container"
import { LayoutFrame } from "../constants/layout-frame"
import { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"
import { CONTAINER_CHILDREN } from "../constants/container-children"
import { validateComponentNode } from "../component-node/validate-component-node"
import { formatNodeName } from "../utils/format-node-name"

/**
 * Walks a section's tree, checking that each node sits in a container that takes it and is not empty,
 * and hands every field name on.
 *
 * @param items - What a container lays out.
 * @param container - The container's type.
 * @param where - The config path and the section, which open each error message.
 * @param onName - Called with each field name, in the order shown, and whether a component node owns it.
 * @throws At the first node that does not fit.
 */
export const validateLayoutItems = (
  items: LayoutItemConfig<ClientText>[],
  container: LayoutContainer,
  where: string,
  onName: (name: string, inComponent: boolean) => void
): void => {
  for (const item of items) {
    if (typeof item === "string") {
      onName(item, false)
      continue
    }

    if (!CONTAINER_CHILDREN[container].includes(item.type)) {
      throw buildConfigError(
        `${where}: ${formatNodeName(item.type)} cannot sit in a ${container}`
      )
    }

    if (item.type === LayoutNodeType.TABS) {
      // A JS config can leave `tabs` or a tab's `fields` out, which the types do not allow.
      const tabs: LayoutTabConfig<ClientText>[] = item.tabs ?? []

      if (tabs.length < 2) {
        throw buildConfigError(`${where}: tabs need at least two tabs`)
      }

      for (const tab of tabs) {
        const tabFields: LayoutItemConfig<ClientText>[] = tab.fields ?? []

        if (!tabFields.length) {
          throw buildConfigError(
            `${where}: a tab "${describeText(tab.label)}" lists no fields`
          )
        }

        validateLayoutItems(tabFields, LayoutFrame.TAB, where, onName)
      }

      continue
    }

    if (item.type === LayoutNodeType.COMPONENT) {
      for (const name of validateComponentNode(item, where)) {
        onName(name, true)
      }

      continue
    }

    // A JS config can leave `fields` out, which the types do not allow.
    const fields: LayoutItemConfig<ClientText>[] = item.fields ?? []

    if (item.type === LayoutNodeType.ROW && fields.length < 2) {
      throw buildConfigError(`${where}: a row needs at least two fields`)
    }

    if (item.type !== LayoutNodeType.ROW && !fields.length) {
      throw buildConfigError(
        `${where}: a ${item.type} "${describeText(item.label)}" lists no fields`
      )
    }

    validateLayoutItems(fields, item.type, where, onName)
  }
}
