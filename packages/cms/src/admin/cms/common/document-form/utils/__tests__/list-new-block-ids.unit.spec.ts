import { listNewBlockIds } from "../list-new-block-ids"

const collection = {
  areas: [{ name: "sections", label: "Sections", blocks: ["card_grid"] }],
  blocks: [
    {
      slug: "card_grid",
      areas: [{ name: "items", label: "Items", blocks: ["card_grid", "card"] }],
    },
    { slug: "card", areas: [] },
  ],
} as unknown as Parameters<typeof listNewBlockIds>[0]

describe("listNewBlockIds", () => {
  it("lists the id of each block saved without one, at any depth", () => {
    expect(
      listNewBlockIds(
        collection,
        {
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid", items: [] },
            {
              mostra_block_type: "card_grid",
              items: [{ mostra_block_type: "card" }],
            },
          ],
        },
        {
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid", items: [] },
            {
              id: "tcgrid_2",
              mostra_block_type: "card_grid",
              items: [{ id: "tcard_1", mostra_block_type: "card" }],
            },
          ],
        }
      )
    ).toEqual([
      { path: "sections.1", type: "card_grid", id: "tcgrid_2" },
      { path: "sections.1.items.0", type: "card", id: "tcard_1" },
    ])
  })

  it("lists nothing for a block the server gave no id yet, as in a draft of a published document", () => {
    const values = { sections: [{ mostra_block_type: "card_grid", items: [] }] }

    expect(listNewBlockIds(collection, values, values)).toEqual([])
  })

  it("lists nothing where the answer has a block of another type", () => {
    expect(
      listNewBlockIds(
        collection,
        { sections: [{ mostra_block_type: "card_grid" }] },
        { sections: [{ id: "tcard_1", mostra_block_type: "card" }] }
      )
    ).toEqual([])
  })
})
