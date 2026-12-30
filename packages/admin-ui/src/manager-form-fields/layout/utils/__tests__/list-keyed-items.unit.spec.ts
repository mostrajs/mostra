import { listKeyedItems } from "../list-keyed-items"

const LABEL = { name: "cta_label" }
const HREF = { name: "cta_href" }

describe("listKeyedItems", () => {
  it("gives each item under the key its component reads, in the node's order", () => {
    expect(
      listKeyedItems({ fields: { href: "cta_href", text: "cta_label" } }, [
        LABEL,
        HREF,
      ])
    ).toEqual([
      { key: "href", item: HREF },
      { key: "text", item: LABEL },
    ])
  })

  it("leaves out an item the form does not show", () => {
    expect(
      listKeyedItems({ fields: ["cta_label", "cta_href"] }, [HREF])
    ).toEqual([{ key: "cta_href", item: HREF }])
  })
})
