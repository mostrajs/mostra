import { listComponentItems } from "../list-component-items"

describe("listComponentItems", () => {
  it("gives each item of a list under its own name", () => {
    expect(listComponentItems({ fields: ["cta_label", "cta_href"] })).toEqual([
      { key: "cta_label", name: "cta_label" },
      { key: "cta_href", name: "cta_href" },
    ])
  })

  it("gives each item of a mapping under the component's key", () => {
    expect(
      listComponentItems({ fields: { text: "cta_label", href: "cta_href" } })
    ).toEqual([
      { key: "text", name: "cta_label" },
      { key: "href", name: "cta_href" },
    ])
  })
})
