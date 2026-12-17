import type { ClientText } from "../../config/types/text"
import type { LayoutSectionConfig } from "../../config/types/layout"
import type { LayoutBox } from "../types/layout-box"
import { prepareBoxTexts } from "./prepare-box-texts"

/**
 * Prepares the texts of a form's sections - a collection's or a block card's - and of every node inside
 * them, at any depth. It walks the node types the layout config has, which the typecheck keeps in step.
 *
 * @param sections - The `admin.sections` of the config.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @param optionalLabel - Whether a section may leave its label out: a collection's may, a block's not.
 * @returns The sections with their texts prepared, every other key as the config wrote it.
 */
export const prepareLayoutTexts = <TSection extends LayoutBox>(
  sections: TSection[],
  translationNs: string | undefined,
  path: string,
  optionalLabel = false
): (Omit<TSection, keyof LayoutBox> &
  Pick<
    LayoutSectionConfig<ClientText>,
    "label" | "description" | "fields"
  >)[] =>
  sections.map((section, index) =>
    prepareBoxTexts(
      section,
      translationNs,
      `${path}: admin section ${index + 1}`,
      optionalLabel
    )
  )
