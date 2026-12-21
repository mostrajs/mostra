import { buildTableRowPath } from "../build-table-row-path"

describe("buildTableRowPath", () => {
  it("builds the drawer's path over the route's page, the table named by its key", () => {
    expect(buildTableRowPath("site_settings", "menu_link", "tmlink_01")).toBe(
      "/cms/site_settings/tables/menu_link/tmlink_01/edit"
    )
  })

  it("builds the drawer over a list's own page, its table under the list's slug", () => {
    expect(buildTableRowPath("post_tag", "post_tag", "tptag_01")).toBe(
      "/cms/post_tag/tables/post_tag/tptag_01/edit"
    )
  })

  it("refuses a page with no route", () => {
    expect(() => buildTableRowPath(undefined, "post_tag", "tptag_01")).toThrow(
      "A CMS page needs a route"
    )
  })
})
