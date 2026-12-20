import { buildTestConfig } from "../../../__tests__/fixtures"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import type { Config } from "../../../config/types/config"
import type { EditMode } from "../../../config/admin-shared/types/edit-mode"
import { prepareRegistry } from "../prepare-registry"
import { buildChangedConfig } from "../../../__tests__/utils/build-changed-config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"

/**
 * Builds a singleton's config with its edit mode and the one of its first section.
 *
 * @param slug - The singleton's slug: the settings have no areas, and the FAQ's one section has one.
 * @param edit - The singleton's `admin.edit`, left out when `undefined`.
 * @param sectionEdit - The section's `edit`, left out when `undefined`.
 * @returns The config.
 */
const buildConfigWithEdits = (
  slug: "settings" | "faq",
  edit: EditMode | undefined,
  sectionEdit: EditMode | undefined
): Config =>
  buildChangedConfig(slug, ({ admin }) => {
    admin.edit = edit
    admin.sections[0].edit = sectionEdit
  })

describe("prepareRegistry, on how a section is edited", () => {
  it.each<[EditMode | undefined, EditMode | undefined, EditMode, boolean]>([
    [undefined, undefined, "drawer", false],
    ["drawer", undefined, "drawer", false],
    ["drawer", "drawer", "drawer", false],
    ["drawer", "page", "page", false],
    ["page", undefined, "page", true],
    ["page", "drawer", "drawer", false],
    ["page", "page", "page", false],
  ])(
    "without areas, under the singleton's %s and its own %s: %s, the shared page %s",
    (edit, sectionEdit, expected, sharesPage) => {
      expect(
        prepareRegistry(buildConfigWithEdits("settings", edit, sectionEdit))
          .collections.settings.admin.sections[0]
      ).toMatchObject({ edit: expected, sharesPage })
    }
  )

  it.each<[EditMode | undefined, EditMode | undefined, boolean]>([
    [undefined, undefined, false],
    ["drawer", undefined, false],
    ["drawer", "page", false],
    ["page", undefined, true],
    ["page", "page", false],
  ])(
    "with areas, under the singleton's %s and its own %s: a page, shared %s",
    (edit, sectionEdit, sharesPage) => {
      expect(
        prepareRegistry(buildConfigWithEdits("faq", edit, sectionEdit))
          .collections.faq.admin.sections[0]
      ).toMatchObject({ edit: "page", sharesPage })
    }
  )

  it("leaves the other sections in the singleton's mode", () => {
    const { sections } = prepareRegistry(
      buildConfigWithEdits("settings", "page", "drawer")
    ).collections.settings.admin

    expect(sections[1]).toMatchObject({ edit: "page", sharesPage: true })
  })

  it.each(["page", "drawer"] as const)(
    "refuses a drawer for a section with areas, under the singleton's %s",
    (edit) => {
      expect(
        findRegistryError(buildConfigWithEdits("faq", edit, "drawer"))
      ).toContain(
        'collection "faq": admin section [0] has areas, so it takes no "edit" "drawer", as a drawer has no blocks'
      )
    }
  )

  it("refuses an unknown mode", () => {
    expect(
      findRegistryError(
        buildConfigWithEdits("settings", undefined, "modal" as never)
      )
    ).toContain(
      'collection "settings": admin section [0]: "edit" needs "page" or "drawer"'
    )
  })

  it("refuses the mode on a list's section", () => {
    expect(
      findRegistryError(
        buildChangedConfig("tag", ({ admin }) => {
          admin.sections[1].edit = "page"
        })
      )
    ).toContain(
      `collection "tag": admin section [1] takes no "edit", as a list's document is edited whole`
    )
  })
})

describe("prepareRegistry, on the key of a section", () => {
  it.each([
    "shippingReturns",
    "shipping returns",
    "shipping/returns",
    "zwroty-ż",
  ])('refuses "%s" in a singleton', (key) => {
    expect(
      findRegistryError(
        buildChangedConfig("settings", ({ admin }) => {
          admin.sections[0].key = key
        })
      )
    ).toContain(
      `collection "settings": admin section key "${key}" takes lowercase letters, digits, "_" and "-" only, as it is part of an address`
    )
  })

  it("takes lowercase letters, digits, _ and - in a singleton, and any key in a list", () => {
    expect(
      findRegistryError(
        buildChangedConfig("settings", ({ admin }) => {
          admin.sections[0].key = "shipping_returns-2"
        })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildChangedConfig("tag", ({ admin }) => {
          admin.sections[0].key = "Shipping returns"
        })
      )
    ).toBe("")
  })
})

describe("prepareRegistry, on a column the model requires", () => {
  const message =
    'collection "faq": "title" is required by its column, which blocks the first save of every other section. Make the column nullable and keep the field\'s "serverValidation"'

  /**
   * Builds the test config with the FAQ, whose title's column is not nullable, in two sections.
   *
   * @param change - Changes the FAQ's config further, in place.
   * @returns The config.
   */
  const buildSplitFaqConfig = (
    change: (faq: CollectionConfig) => void = () => undefined
  ) =>
    buildChangedConfig("faq", (faq) => {
      faq.admin.sections = [
        { key: "faq", label: "FAQ", fields: ["title"] },
        {
          key: "questions",
          label: "Questions",
          fields: [],
          areas: ["questions"],
        },
      ]
      change(faq)
    })

  it("takes it in a singleton edited in one place", () => {
    expect(findRegistryError(buildTestConfig())).toBe("")
    expect(findRegistryError(buildSplitFaqConfig())).toBe("")
  })

  it("refuses it when each section is edited alone", () => {
    expect(
      findRegistryError(
        buildSplitFaqConfig(({ admin }) => {
          delete admin.edit
        })
      )
    ).toContain(message)
  })

  it("refuses it when one section leaves the singleton's page", () => {
    expect(
      findRegistryError(
        buildSplitFaqConfig(({ admin }) => {
          admin.sections[1].edit = "page"
        })
      )
    ).toContain(message)
  })

  it("takes it in a list, whose document is edited whole", () => {
    expect(
      findRegistryError(
        buildSplitFaqConfig((faq) => {
          delete faq.singleton
        })
      )
    ).toBe("")
  })
})
