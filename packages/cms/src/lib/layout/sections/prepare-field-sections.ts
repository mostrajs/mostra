import { buildConfigError } from "../../config/build-config-error"
import { validateFieldSections } from "./validate-field-sections"
import { validateScopeKeys } from "../validation-scope/validate-scope-keys"
import { validateSectionKeys } from "./utils/validate-section-keys"
import { prepareLayoutTexts } from "../texts/prepare-layout-texts"
import { prepareSectionEdit } from "./utils/prepare-section-edit"
import type { RegistryField } from "../../field/types/field"
import type { ValidationScopeMode } from "../../config/types/collection"
import type { LayoutSectionConfig } from "../../config/types/layout"
import type { RegistryLayoutSection } from "../types/layout-section"

/**
 * Refuses a section that names a `type` or a `collection`, as a section lays out its own collection's
 * fields alone: another collection's table stands on a route, `admin.routes`.
 *
 * @param sections - The collection's `admin.sections`.
 * @param path - Where the config sits, for error messages.
 * @throws At the first section that names one.
 */
const validateOwnSections = (
  sections: LayoutSectionConfig[],
  path: string
): void => {
  sections.forEach((section, index) => {
    // A JS config, or one written before routes took tables, can give these; the types do not allow it.
    const { type, collection } = (section ?? {}) as Record<string, unknown>

    if (type !== undefined || collection !== undefined) {
      throw buildConfigError(
        `${path}: admin section [${index}] lays out its own fields alone: show another collection's table on a route, in admin "routes"`
      )
    }
  })
}

/**
 * Prepares a collection's form sections: their texts, then the checks, then each section's position and
 * how it is edited.
 * Every field and area of the collection sits in one of them.
 *
 * @param fields - The fields of the collection.
 * @param areas - The names of its areas.
 * @param unique - The fields a unique index covers alone.
 * @param sections - Its `admin.sections`.
 * @param validationScope - What a save of the collection checks together.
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
  validationScope: ValidationScopeMode,
  editing: { edit: RegistryLayoutSection["edit"]; singleton: boolean },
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
  validateScopeKeys(prepared, validationScope, path)

  return prepared.map((section) => ({
    ...section,
    position: section.position ?? "main",
    ...prepareSectionEdit(section, editing),
  }))
}
