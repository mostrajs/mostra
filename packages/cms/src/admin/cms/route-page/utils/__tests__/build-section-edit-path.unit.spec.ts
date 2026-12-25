import { buildSectionEditPath } from "../build-section-edit-path"
import { EditMode } from "../../../../../lib/config/admin-shared/constants/edit-mode"

describe("buildSectionEditPath", () => {
  it("opens the drawer of a section edited in one", () => {
    expect(
      buildSectionEditPath("site_settings", "footer", {
        key: "contact",
        edit: EditMode.DRAWER,
        sharesPage: false,
      })
    ).toBe("/cms/site_settings/sections/footer/contact/edit")
  })

  it("opens the singleton's page for a section that shares it", () => {
    expect(
      buildSectionEditPath("site_settings", "footer", {
        key: "contact",
        edit: EditMode.PAGE,
        sharesPage: true,
      })
    ).toBe("/cms/site_settings/footer/singleton")
  })

  it("opens a section's own page", () => {
    expect(
      buildSectionEditPath("site_settings", "footer", {
        key: "contact",
        edit: EditMode.PAGE,
        sharesPage: false,
      })
    ).toBe("/cms/site_settings/footer/singleton/contact")
  })
})
