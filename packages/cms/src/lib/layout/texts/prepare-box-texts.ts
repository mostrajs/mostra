import type { LayoutItemConfig } from "../../config/types/layout"
import type { ClientText, ConfigText } from "../../config/types/text"
import { prepareOptionalText } from "./prepare-optional-text"
import type { LayoutBox } from "../types/layout-box"
import { prepareConfigText } from "../../config/prepare-config-text"

/**
 * Prepares a layout node's texts and those of the nodes it holds; a field's name and a row stay as they
 * are.
 *
 * @param item - The node, or a field's name.
 * @param translationNs - The config's `admin.translationNs`.
 * @param where - The node's place, for error messages.
 * @returns The node with its texts prepared.
 */
const prepareItemTexts = (
  item: LayoutItemConfig,
  translationNs: string | undefined,
  where: string
): LayoutItemConfig<ClientText> => {
  if (typeof item === "string" || item.type === "row") {
    return item
  }

  if (item.type === "tabs") {
    return {
      ...item,
      // A JS config can leave `tabs` out; the section checks refuse the empty list.
      tabs: (item.tabs ?? []).map((tab, index) =>
        prepareBoxTexts(tab, translationNs, `${where}: tab ${index + 1}`)
      ),
    } as LayoutItemConfig<ClientText>
  }

  if (item.type === "component") {
    return {
      ...item,
      label: prepareOptionalText(
        item.label,
        translationNs,
        `${where}: component label`
      ),
      description: prepareOptionalText(
        item.description,
        translationNs,
        `${where}: component description`
      ),
    }
  }

  return prepareBoxTexts(
    item,
    translationNs,
    `${where}: ${item.type}`
  ) as LayoutItemConfig<ClientText>
}

/**
 * Prepares the texts of a node that holds items under a label, and of the nodes inside it.
 *
 * @param box - The node.
 * @param translationNs - The config's `admin.translationNs`.
 * @param where - The node's place, for error messages.
 * @param optionalLabel - Whether the node may leave its label out: a collection's section.
 * @returns The node with its texts prepared; a JS config's missing `fields` come back empty, which the
 * section checks refuse as they do a missing list.
 */
export const prepareBoxTexts = <TBox extends LayoutBox>(
  box: TBox,
  translationNs: string | undefined,
  where: string,
  optionalLabel = false
) => ({
  ...box,
  label:
    optionalLabel && box.label === undefined
      ? undefined
      : prepareConfigText(
          box.label as ConfigText,
          translationNs,
          `${where} label`
        ),
  description: prepareOptionalText(
    box.description,
    translationNs,
    `${where} description`
  ),
  fields: (box.fields ?? []).map((item) =>
    prepareItemTexts(item, translationNs, where)
  ),
})
