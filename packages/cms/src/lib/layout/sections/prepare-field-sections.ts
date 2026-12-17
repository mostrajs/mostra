import { buildConfigError } from "../../config/build-config-error"
import { validateFieldSections } from "./validate-field-sections"
import { validateSectionScopes } from "../validation-scope/validate-section-scopes"
import { validateSectionKeys } from "./validate-section-keys"
import { prepareLayoutTexts } from "../texts/prepare-layout-texts"
import { prepareSectionEdit } from "./prepare-section-edit"
import type { RegistryField } from "../../field/types/field"
import type { ValidationScopeMode } from "../../config/types/collection"
import type { LayoutSectionConfig } from "../../config/types/layout"
import type { CollectionEditing } from "../types/collection-editing"
import type { RegistryLayoutSection } from "../types/layout-section"
import { validateOwnSections } from "./validate-own-sections"

/**
 * Prepares a collection's form sections: their texts, then the checks, then each section's position and
 * how it is edited.
 * Every field and area of the collection sits in one of them.
 *
 * @param fields - The fields of the collection.
 * @param areas - The names of its areas.
 * @param unique - The fields a unique index covers alone.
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
  unique: string[],
  sections: LayoutSectionConfig[],
  validationScopeMode: ValidationScopeMode,
  editing: CollectionEditing,
  translationNs: string | undefined,
  path: string
): RegistryLayoutSection[] => {
  // A JS config can leave `admin` or its sections out, which the types do not allow.
  if (!Array.isArray(sections) || !sections.length) {
    throw buildConfigError(
      `${path}: admin needs "sections", at least one, that hold every field and area`
    )
  }

  validateOwnSections(sections, path)

  const prepared = prepareLayoutTexts(sections, translationNs, path, true)

  validateFieldSections(
    fields,
    areas,
    unique,
    prepared,
    { fields: fields.map(({ name }) => name), areas },
    path
  )
  validateSectionKeys(prepared, path)
  validateSectionScopes(prepared, validationScopeMode, path)

  return prepared.map((section) => ({
    ...section,
    position: section.position ?? "main",
    ...prepareSectionEdit(section, editing),
  }))
}
