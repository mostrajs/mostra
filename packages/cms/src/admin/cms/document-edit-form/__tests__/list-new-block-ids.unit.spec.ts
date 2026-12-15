import { listNewBlockIds } from "../list-new-block-ids"

const collection = {
  areas: [{ name: "sections", label: "Sections", blocks: ["step"] }],
  blocks: [
    {
      slug: "step",
      areas: [{ name: "tips", label: "Tips", blocks: ["step", "tip"] }],
    },
    { slug: "tip", areas: [] },
  ],
} as unknown as Parameters<typeof listNewBlockIds>[0]

describe("listNewBlockIds", () => {
  it("lists the id of each block saved without one, at any depth", () => {
    expect(
      listNewBlockIds(
        collection,
        {
          sections: [
            { id: "step_1", mostra_block_type: "step", tips: [] },
            {
              mostra_block_type: "step",
              tips: [{ mostra_block_type: "tip" }],
            },
          ],
        },
        {
          sections: [
            { id: "step_1", mostra_block_type: "step", tips: [] },
            {
              id: "step_2",
              mostra_block_type: "step",
              tips: [{ id: "tip_1", mostra_block_type: "tip" }],
            },
          ],
        }
      )
    ).toEqual([
      { path: "sections.1", type: "step", id: "step_2" },
      { path: "sections.1.tips.0", type: "tip", id: "tip_1" },
    ])
  })

  it("lists nothing for a block the server gave no id yet, as in a draft of a published document", () => {
    const values = { sections: [{ mostra_block_type: "step", tips: [] }] }

    expect(listNewBlockIds(collection, values, values)).toEqual([])
  })

  it("lists nothing where the answer has a block of another type", () => {
    expect(
      listNewBlockIds(
        collection,
        { sections: [{ mostra_block_type: "step" }] },
        { sections: [{ id: "tip_1", mostra_block_type: "tip" }] }
      )
    ).toEqual([])
  })
})
