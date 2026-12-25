import { buildTestConfig } from "../../../__tests__/fixtures"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import type { Config } from "../../../config/types/config"
import { prepareRegistry } from "../prepare-registry"
import { buildChangedConfig } from "../../../__tests__/utils/build-changed-config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"
import { EditMode } from "../../../config/admin-shared/constants/edit-mode"

/**
 * Builds a singleton's config with its edit mode and the one of its first section.
 *
 * @param slug - The singleton's slug: the site settings have no areas, and the footer's one section has one.
 * @param edit - The singleton's `admin.edit`, left out when `undefined`.
 * @param sectionEdit - The section's `edit`, left out when `undefined`.
 * @returns The config.
 */
const buildConfigWithEdits = (
  slug: "site_settings" | "footer",
  edit: EditMode | undefined,
  sectionEdit: EditMode | undefined
): Config =>
  buildChangedConfig(slug, ({ admin }) => {
    admin.edit = edit
    admin.sections[0].edit = sectionEdit
  })

describe("prepareRegistry, on how a section is edited", () => {
  it.each<[EditMode | undefined, EditMode | undefined, EditMode, boolean]>([
    [undefined, undefined, EditMode.DRAWER, false],
    [EditMode.DRAWER, undefined, EditMode.DRAWER, false],
    [EditMode.DRAWER, EditMode.DRAWER, EditMode.DRAWER, false],
    [EditMode.DRAWER, EditMode.PAGE, EditMode.PAGE, false],
    [EditMode.PAGE, undefined, EditMode.PAGE, true],
    [EditMode.PAGE, EditMode.DRAWER, EditMode.DRAWER, false],
    [EditMode.PAGE, EditMode.PAGE, EditMode.PAGE, false],
  ])(
    "without areas, under the singleton's %s and its own %s: %s, the shared page %s",
    (edit, sectionEdit, expected, sharesPage) => {
      expect(
        prepareRegistry(
          buildConfigWithEdits("site_settings", edit, sectionEdit)
        ).collections.site_settings.admin.sections[0]
      ).toMatchObject({ edit: expected, sharesPage })
    }
  )

  it.each<[EditMode | undefined, EditMode | undefined, boolean]>([
    [undefined, undefined, false],
    [EditMode.DRAWER, undefined, false],
    [EditMode.DRAWER, EditMode.PAGE, false],
    [EditMode.PAGE, undefined, true],
    [EditMode.PAGE, EditMode.PAGE, false],
  ])(
    "with areas, under the singleton's %s and its own %s: a page, shared %s",
    (edit, sectionEdit, sharesPage) => {
      expect(
        prepareRegistry(buildConfigWithEdits("footer", edit, sectionEdit))
          .collections.footer.admin.sections[0]
      ).toMatchObject({ edit: EditMode.PAGE, sharesPage })
    }
  )

  it("leaves the other sections in the singleton's mode", () => {
    const { sections } = prepareRegistry(
      buildConfigWithEdits("site_settings", EditMode.PAGE, EditMode.DRAWER)
    ).collections.site_settings.admin

    expect(sections[1]).toMatchObject({ edit: EditMode.PAGE, sharesPage: true })
  })

  it.each(Object.values(EditMode))(
    "refuses a drawer for a section with areas, under the singleton's %s",
    (edit) => {
      expect(
        findRegistryError(buildConfigWithEdits("footer", edit, EditMode.DRAWER))
      ).toContain(
        'collection "footer": admin section [0] has areas, so it takes no "edit" "drawer", as a drawer has no blocks'
      )
    }
  )

  it("refuses an unknown mode", () => {
    expect(
      findRegistryError(
        buildConfigWithEdits("site_settings", undefined, "modal" as never)
      )
    ).toContain(
      'collection "site_settings": admin section [0]: "edit" needs "page" or "drawer"'
    )
  })

  it("refuses the mode on a list's section", () => {
    expect(
      findRegistryError(
        buildChangedConfig("post_tag", ({ admin }) => {
          admin.sections[1].edit = EditMode.PAGE
        })
      )
    ).toContain(
      `collection "post_tag": admin section [1] takes no "edit", as a list's document is edited whole`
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
        buildChangedConfig("site_settings", ({ admin }) => {
          admin.sections[0].key = key
        })
      )
    ).toContain(
      `collection "site_settings": admin section key "${key}" takes lowercase letters, digits, "_" and "-" only, as it is part of an address`
    )
  })

  it("takes lowercase letters, digits, _ and - in a singleton, and any key in a list", () => {
    expect(
      findRegistryError(
        buildChangedConfig("site_settings", ({ admin }) => {
          admin.sections[0].key = "shipping_returns-2"
        })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildChangedConfig("post_tag", ({ admin }) => {
          admin.sections[0].key = "Shipping returns"
        })
      )
    ).toBe("")
  })
})

describe("prepareRegistry, on a column the model requires", () => {
  const message =
    'collection "footer": "title" is required by its column, which blocks the first save of every other section. Make the column nullable and keep the field\'s "serverValidation"'

  /**
   * Builds the test config with the footer, whose title's column is not nullable, in two sections.
   *
   * @param change - Changes the footer's config further, in place.
   * @returns The config.
   */
  const buildSplitFooterConfig = (
    change: (footer: CollectionConfig) => void = () => undefined
  ) =>
    buildChangedConfig("footer", (footer) => {
      footer.admin.sections = [
        { key: "footer", label: "Footer", fields: ["title"] },
        {
          key: "columns",
          label: "Columns",
          fields: [],
          areas: ["columns"],
        },
      ]
      change(footer)
    })

  it("takes it in a singleton edited in one place", () => {
    expect(findRegistryError(buildTestConfig())).toBe("")
    expect(findRegistryError(buildSplitFooterConfig())).toBe("")
  })

  it("refuses it when each section is edited alone", () => {
    expect(
      findRegistryError(
        buildSplitFooterConfig(({ admin }) => {
          delete admin.edit
        })
      )
    ).toContain(message)
  })

  it("refuses it when one section leaves the singleton's page", () => {
    expect(
      findRegistryError(
        buildSplitFooterConfig(({ admin }) => {
          admin.sections[1].edit = EditMode.PAGE
        })
      )
    ).toContain(message)
  })

  it("takes it in a list, whose document is edited whole", () => {
    expect(
      findRegistryError(
        buildSplitFooterConfig((footer) => {
          delete footer.singleton
        })
      )
    ).toBe("")
  })
})
