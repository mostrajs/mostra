import { buildSectionEditPath } from "../build-section-edit-path"

/**
 * Builds a singleton as the path reads it.
 *
 * @param edit - Its `admin.edit`.
 * @returns The singleton.
 */
const singletonWith = (edit: "page" | "drawer") => ({
  slug: "footer",
  admin: { edit, sections: [], route: "settings", actions: [] },
})

describe("buildSectionEditPath", () => {
  it("opens the section's drawer of a singleton edited in drawers", () => {
    expect(
      buildSectionEditPath("settings", singletonWith("drawer"), "contact")
    ).toBe("/cms/settings/sections/footer/contact/edit")
  })

  it("opens the singleton's page for every section of one edited on its page", () => {
    expect(
      buildSectionEditPath("settings", singletonWith("page"), "contact")
    ).toBe("/cms/settings/footer/singleton")
  })
})
