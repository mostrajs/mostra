import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import type { LayoutSectionConfig } from "../../../config/admin-shared/types/layout"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import { buildChangedConfig } from "../../../__tests__/utils/build-changed-config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"

describe("prepareFieldSections", () => {
  it("keeps each section's key, its position filled in", () => {
    const { sections } =
      prepareRegistry(buildTestConfig()).collections.recipe.admin

    expect(sections.map(({ key, position }) => ({ key, position }))).toEqual([
      { key: "recipe", position: "main" },
      { key: "media", position: "side" },
      { key: "content", position: "main" },
    ])
  })

  it.each(["page", "drawer"] as const)(
    "gives a list's sections its %s mode, and no shared page",
    (edit) => {
      const config = buildTestConfig()
      const tag = config.collections.find(({ slug }) => slug === "tag")!
      tag.admin = { ...tag.admin, edit }

      const { sections } = prepareRegistry(config).collections.tag.admin

      expect(
        sections.every(
          (section) => section.edit === edit && !section.sharesPage
        )
      ).toBe(true)
    }
  )

  it("keeps a section without a label, which draws no heading", () => {
    const config = buildChangedConfig("recipe", (recipe) => {
      delete recipe.admin.sections[0].label
    })

    expect(
      prepareRegistry(config).collections.recipe.admin.sections[0]
    ).toMatchObject({ key: "recipe", label: undefined })
  })

  it("refuses a singleton's section without a label, which titles its card", () => {
    const config = buildTestConfig()
    const settings = config.collections.find(({ slug }) => slug === "settings")!
    delete settings.admin.sections[0].label

    expect(findRegistryError(config)).toContain(
      `collection "settings": a singleton's admin section [0] needs a "label"`
    )
  })

  it("names a section without a label by its place in an error", () => {
    const config = buildChangedConfig("recipe", (recipe) => {
      const [section] = recipe.admin.sections as LayoutSectionConfig[]
      delete section.label
      section.fields = [...section.fields, "nope"]
    })

    expect(findRegistryError(config)).toContain(
      'collection "recipe": admin section [0] names "nope", which is not an editable field'
    )
  })

  it.each<[string, (recipe: CollectionConfig) => void, string]>([
    [
      "a collection without sections",
      (recipe) => {
        recipe.admin = { ...recipe.admin, sections: [] }
      },
      'collection "recipe": admin needs "sections", at least one',
    ],
    [
      "a collection whose config leaves admin out",
      (recipe) => {
        delete (recipe as { admin?: unknown }).admin
      },
      'collection "recipe": admin needs "sections", at least one',
    ],
    [
      "fields no section holds",
      (recipe) => {
        ;(recipe.admin.sections[0] as LayoutSectionConfig).fields = [
          "title",
          "slug",
        ]
      },
      'collection "recipe": "servings", "vegan", "cooked_at", "difficulty", "status", "labels", "notes", "summary", "related_recipe_id", "tag_ids" sit in no admin section',
    ],
    [
      "an area no section holds",
      (recipe) => {
        recipe.admin.sections = recipe.admin.sections.filter(
          ({ key }) => key !== "content"
        )
      },
      'collection "recipe": area "sections" sit in no admin section',
    ],
  ])("refuses %s", (_name, change, message) => {
    expect(findRegistryError(buildChangedConfig("recipe", change))).toContain(
      message
    )
  })
})
