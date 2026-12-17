import { buildSectionEditPath } from "../build-section-edit-path"

describe("buildSectionEditPath", () => {
  it("opens the drawer of a section edited in one", () => {
    expect(
      buildSectionEditPath("settings", "footer", {
        key: "contact",
        edit: "drawer",
        sharesPage: false,
      })
    ).toBe("/cms/settings/sections/footer/contact/edit")
  })

  it("opens the singleton's page for a section that shares it", () => {
    expect(
      buildSectionEditPath("settings", "footer", {
        key: "contact",
        edit: "page",
        sharesPage: true,
      })
    ).toBe("/cms/settings/footer/singleton")
  })

  it("opens a section's own page", () => {
    expect(
      buildSectionEditPath("settings", "footer", {
        key: "contact",
        edit: "page",
        sharesPage: false,
      })
    ).toBe("/cms/settings/footer/singleton/contact")
  })
})
