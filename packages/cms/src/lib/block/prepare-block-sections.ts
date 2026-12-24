import {
  validateFieldSections,
  validateSectionScopes,
  prepareLayoutTexts,
} from "../layout"
import type { RegistryField } from "../field"
import type { ClientText, LayoutBlockSectionConfig } from "../config"
import { validateBlockSectionOptions } from "./validate-block-section-options"

/**
 * Prepares a block card's sections - their texts, then the checks: fields only, since a card has no
 * columns and lays no areas out.
 *
 * @param fields - The fields of the block.
 * @param sections - Its `admin.sections`.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @returns The sections as the config lists them, their texts sectionsWithTexts.
 * @throws At the first section that does not fit, a JS config's `position` or `areas` included. Also at a
 * `validationScope` inside one, as a block is checked whole.
 */
export const prepareBlockSections = (
  fields: RegistryField[],
  sections: LayoutBlockSectionConfig[],
  translationNs: string | undefined,
  path: string
): LayoutBlockSectionConfig<ClientText>[] => {
  // A block's section keeps its label required, which the texts' walk prepares and checks.
  const sectionsWithTexts = prepareLayoutTexts(
    sections,
    translationNs,
    path
  ) as LayoutBlockSectionConfig<ClientText>[]

  validateBlockSectionOptions(sectionsWithTexts, path)
  // A block's fields may stand outside its sections, before them on its card.
  validateFieldSections(
    fields,
    [],
    [],
    sectionsWithTexts,
    { fields: [], areas: [] },
    path
  )
  validateSectionScopes(sectionsWithTexts, "block", path)

  return sectionsWithTexts
}
