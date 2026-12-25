import { buildTestConfig } from "../../../__tests__/fixtures"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import type { LayoutSectionConfig } from "../../../config/admin-shared/types/layout"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import { buildChangedConfig } from "../../../__tests__/utils/build-changed-config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"
import { EditMode } from "../../../config/admin-shared/constants/edit-mode"

describe("prepareFieldSections", () => {
  it("keeps each section's key, its position filled in", () => {
    const { sections } =
      prepareRegistry(buildTestConfig()).collections.post.admin

    expect(sections.map(({ key, position }) => ({ key, position }))).toEqual([
      { key: "post", position: ColumnPosition.MAIN },
      { key: "media", position: ColumnPosition.SIDE },
      { key: "content", position: ColumnPosition.MAIN },
      { key: "details", position: ColumnPosition.SIDE },
    ])
  })

  it.each(Object.values(EditMode))(
    "gives a list's sections its %s mode, and no shared page",
    (edit) => {
      const config = buildTestConfig()
      const tag = config.collections.find(({ slug }) => slug === "post_tag")!
      tag.admin = { ...tag.admin, edit }

      const { sections } = prepareRegistry(config).collections.post_tag.admin

      expect(
        sections.every(
          (section) => section.edit === edit && !section.sharesPage
        )
      ).toBe(true)
    }
  )

  it("keeps a section without a label, which draws no heading", () => {
    const config = buildChangedConfig("post", (post) => {
      delete post.admin.sections[0].label
    })

    expect(
      prepareRegistry(config).collections.post.admin.sections[0]
    ).toMatchObject({ key: "post", label: undefined })
  })

  it("refuses a singleton's section without a label, which titles its card", () => {
    const config = buildTestConfig()
    const siteSettings = config.collections.find(
      ({ slug }) => slug === "site_settings"
    )!
    delete siteSettings.admin.sections[0].label

    expect(findRegistryError(config)).toContain(
      `collection "site_settings": a singleton's admin section [0] needs a "label"`
    )
  })

  it("names a section without a label by its place in an error", () => {
    const config = buildChangedConfig("post", (post) => {
      const [section] = post.admin.sections as LayoutSectionConfig[]
      delete section.label
      section.fields = [...section.fields, "nope"]
    })

    expect(findRegistryError(config)).toContain(
      'collection "post": admin section [0] names "nope", which is not an editable field'
    )
  })

  it.each<[string, (post: CollectionConfig) => void, string]>([
    [
      "a collection without sections",
      (post) => {
        post.admin = { ...post.admin, sections: [] }
      },
      'collection "post": admin needs "sections", at least one',
    ],
    [
      "a collection whose config leaves admin out",
      (post) => {
        delete (post as { admin?: unknown }).admin
      },
      'collection "post": admin needs "sections", at least one',
    ],
    [
      "fields no section holds",
      (post) => {
        ;(post.admin.sections[0] as LayoutSectionConfig).fields = [
          "title",
          "slug",
        ]
      },
      'collection "post": "reading_time", "featured", "published_on", "layout", "status", "keywords", "notes", "body", "related_post_id", "tag_ids" sit in no admin section',
    ],
    [
      "an area no section holds",
      (post) => {
        post.admin.sections = post.admin.sections.filter(
          ({ key }) => key !== "content"
        )
      },
      'collection "post": area "sections" sit in no admin section',
    ],
  ])("refuses %s", (_name, change, message) => {
    expect(findRegistryError(buildChangedConfig("post", change))).toContain(
      message
    )
  })
})
