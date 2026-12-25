import type { ValidationScopeMode, LayoutSectionConfig } from "../../config"
import { validateFieldSections } from "./validate-field-sections"
import { validateSectionScopes } from "../validation-scope/validate-section-scopes"
import { validateSectionKeys } from "./validate-section-keys"
import { prepareLayoutTexts } from "../texts/prepare-layout-texts"
import { prepareSectionEdit } from "./prepare-section-edit"
import type { RegistryField } from "../../field"
import type { CollectionEditing } from "../types/collection-editing"
import type { RegistryLayoutSection } from "../admin-shared/types/layout-section"
import { validateOwnSections } from "./validate-own-sections"
import { ColumnPosition } from "../../../shared/layout/constants/column-position"

/**
 * Prepares a collection's form sections: their texts, then the checks, then each section's position and
 * how it is edited.
 * Every field and area of the collection sits in one of them.
 *
 * @param fields - The fields of the collection.
 * @param areas - The names of its areas.
 * @param uniqueFields - The fields a unique index covers alone.
 * @param sections - Its `admin.sections`.
 * @param validationScopeMode - What a save of the collection checks together.
 * @param editing - The collection's edit mode, its default filled in, and whether it is a singleton.
 * @param translationNs - The config's `admin.translationNs`.
 * @param path - Where the config sits, for error messages.
 * @returns The sections, in the main column unless placed on the side, each with how it is edited.
 * @throws When the collection has no sections, or at the first section that does not fit.
 */
export const prepareFieldSections = (
  fields: RegistryField[],
  areas: string[],
  uniqueFields: string[],
  sections: LayoutSectionConfig[],
  validationScopeMode: ValidationScopeMode,
  editing: CollectionEditing,
  translationNs: string | undefined,
  path: string
): RegistryLayoutSection[] => {
  validateOwnSections(sections, path)

  const sectionsWithTexts = prepareLayoutTexts(
    sections,
    translationNs,
    path,
    true
  )

  validateFieldSections(
    fields,
    areas,
    uniqueFields,
    sectionsWithTexts,
    { fields: fields.map(({ name }) => name), areas },
    path
  )
  validateSectionKeys(sectionsWithTexts, path)
  validateSectionScopes(sectionsWithTexts, validationScopeMode, path)

  return sectionsWithTexts.map((section) => ({
    ...section,
    position: (section.position ?? ColumnPosition.MAIN) as ColumnPosition,
    ...prepareSectionEdit(section, editing),
  }))
}
