import { buildPath } from "../build-path"

describe("buildPath", () => {
  it("builds a route's page, and a path under it", () => {
    expect(buildPath("pages")).toBe("/cms/pages")
    expect(buildPath("pages", "tpage_01")).toBe("/cms/pages/tpage_01")
    expect(buildPath("settings", "tables", "links", "tsl_01", "edit")).toBe(
      "/cms/settings/tables/links/tsl_01/edit"
    )
  })

  it("refuses a collection on no route, which has no page", () => {
    expect(() => buildPath(undefined)).toThrow("A CMS page needs a route")
  })
})
