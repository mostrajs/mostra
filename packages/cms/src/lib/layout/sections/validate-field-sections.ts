import {
  buildConfigError,
  describeText,
  type ClientText,
  type LayoutSectionConfig,
} from "../../config"
import type { RegistryField } from "../../field"
import { validateComponentField } from "../component-node/validate-component-field"
import { validateLayoutItems } from "./validate-layout-items"
import { LayoutFrame } from "../constants/layout-frame"

/** The names of the fields and the areas that must each sit in a section. */
export type RequiredSectionNames = {
  fields: string[]
  areas: string[]
}

/**
 * Checks that each form section names editable fields and areas of what it lays out, each in one
 * section at most, that the nodes of its tree sit where they may, that a component node owns
 * neither a slug, a media or a `richtext` field nor a unique field, and that every name `required`
 * lists sits in a section.
 *
 * @param fields - The fields of the collection or block.
 * @param areas - The names of its areas.
 * @param uniqueFields - The fields a unique index covers alone, which the Admin checks as the editor types.
 * @param sections - Its `admin.sections`, their texts prepared.
 * @param required - The fields and areas no section may leave out.
 * @param path - Where the config sits, for error messages.
 * @throws At the first section that does not fit, or naming every required field and area left out.
 */
export const validateFieldSections = (
  fields: RegistryField[],
  areas: string[],
  uniqueFields: string[],
  sections: Pick<
    LayoutSectionConfig<ClientText>,
    "label" | "fields" | "areas"
  >[],
  required: RequiredSectionNames,
  path: string
): void => {
  const sectionedFields = new Set<string>()
  const sectionedAreas = new Set<string>()

  sections.forEach((section, index) => {
    const where =
      section.label === undefined
        ? `${path}: admin section [${index}]`
        : `${path}: admin section "${describeText(section.label)}"`

    if (!section.fields.length && !section.areas?.length) {
      throw buildConfigError(`${where} lists no fields or areas`)
    }

    validateLayoutItems(
      section.fields,
      LayoutFrame.SECTION,
      where,
      (name, inComponent) => {
        const field = fields.find((candidate) => candidate.name === name)

        if (!field) {
          throw buildConfigError(
            `${where} names "${name}", which is not an editable field`
          )
        }

        if (inComponent) {
          validateComponentField(field, uniqueFields, where)
        }

        if (sectionedFields.has(name)) {
          throw buildConfigError(
            `${path}: "${name}" is in more than one admin section`
          )
        }

        sectionedFields.add(name)
      }
    )

    for (const name of section.areas ?? []) {
      if (!areas.includes(name)) {
        throw buildConfigError(`${where} names "${name}", which is not an area`)
      }

      if (sectionedAreas.has(name)) {
        throw buildConfigError(
          `${path}: area "${name}" is in more than one admin section`
        )
      }

      sectionedAreas.add(name)
    }
  })

  const missing = [
    ...required.fields
      .filter((name) => !sectionedFields.has(name))
      .map((name) => `"${name}"`),
    ...required.areas
      .filter((name) => !sectionedAreas.has(name))
      .map((name) => `area "${name}"`),
  ]

  if (missing.length) {
    throw buildConfigError(
      `${path}: ${missing.join(", ")} sit in no admin section; place each in one`
    )
  }
}
