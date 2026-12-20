import { buildTestConfig } from "../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared/types/collection"
import { prepareRegistry } from "../../../../../lib/registry/definition/prepare-registry"
import { pickChangedScopes } from "../utils/pick-changed-scopes"
import { buildSavedValues } from "../utils/build-saved-values"
import { buildEditDefaults } from "../utils/build-edit-defaults"
import { buildEditSchema } from "../utils/build-edit-schema"

/**
 * Prepares the test settings, a singleton whose title has a default, as the Admin receives it.
 *
 * @param sections - The fields of each of its sections.
 * @returns The collection.
 */
const buildSettingsWithSections = (
  ...sections: string[][]
): ClientCollection => {
  const config = buildTestConfig()
  const settings = config.collections.find(({ slug }) => slug === "settings")!
  settings.admin = {
    sections: sections.map((fields, index) => ({
      key: `section_${index}`,
      label: `Section ${index}`,
      fields,
    })),
  }

  return prepareRegistry(config).collections
    .settings as unknown as ClientCollection
}

/**
 * Builds what a save sends, as the form's resolver does.
 *
 * @param collection - The collection.
 * @param values - The form's values.
 * @param savedValues - The values the form opened with or last saved.
 * @returns The values to send.
 */
const buildSave = (
  collection: ClientCollection,
  values: Record<string, unknown>,
  savedValues: Record<string, unknown>
): Record<string, unknown> =>
  buildEditSchema(collection).parse({
    document: pickChangedScopes(collection, values, savedValues, {}),
  }).document

describe("the form of a document before its first save", () => {
  const ONE_SECTION = [["title", "featured_note", "featured_recipe_id"]]
  const TWO_SECTIONS = [["title", "featured_recipe_id"], ["featured_note"]]

  it("starts with the defaults of the fields, and a stored document with what it stores", () => {
    const collection = buildSettingsWithSections(...ONE_SECTION)

    expect(buildEditDefaults(collection, null).document.title).toBe("Our shop")
    expect(
      buildEditDefaults(collection, { id: "tset_1", title: null }).document
        .title
    ).toBe("")
  })

  it("sends the default beside the changed field, at the first save and at the next one", () => {
    const collection = buildSettingsWithSections(...ONE_SECTION)
    const opened = buildEditDefaults(collection, null).document
    const typed = { ...opened, featured_note: "Free delivery" }
    const first = buildSave(collection, typed, opened)
    const saved = buildSavedValues(opened, typed, first)
    const next = buildSave(
      collection,
      { ...typed, featured_note: "Free returns" },
      saved
    )

    expect(first).toEqual({
      title: "Our shop",
      featured_note: "Free delivery",
      featured_recipe_id: null,
    })
    expect(next).toEqual({ ...first, featured_note: "Free returns" })
  })

  it("sends a default the editor emptied as null", () => {
    const collection = buildSettingsWithSections(...TWO_SECTIONS)
    const opened = buildEditDefaults(collection, null).document

    expect(buildSave(collection, { ...opened, title: "" }, opened)).toEqual({
      title: null,
      featured_recipe_id: null,
    })
  })

  it("leaves the default of another section to the server, and still has it at the next save", () => {
    const collection = buildSettingsWithSections(...TWO_SECTIONS)
    const opened = buildEditDefaults(collection, null).document
    const typed = { ...opened, featured_note: "Free delivery" }
    const first = buildSave(collection, typed, opened)
    const saved = buildSavedValues(opened, typed, first)

    expect(first).toEqual({ featured_note: "Free delivery" })
    expect(
      buildSave(collection, { ...typed, featured_recipe_id: "trec_1" }, saved)
    ).toEqual({ title: "Our shop", featured_recipe_id: "trec_1" })
  })
})
