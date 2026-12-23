import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { listRemovedRowIds } from "../list-removed-row-ids"

describe("listRemovedRowIds", () => {
  const registry = prepareRegistry(buildTestConfig())
  const post = registry.collections.post
  const before = {
    id: "tpost_1",
    sections: [
      {
        id: "tcgrid_1",
        mostra_block_type: "card_grid",
        items: [{ id: "tcard_1", mostra_block_type: "card" }],
      },
      { id: "tcgrid_2", mostra_block_type: "card_grid", items: [] },
    ],
  }

  it("lists a removed block with the blocks under it, which its cascade removed", () => {
    const after = {
      id: "tpost_1",
      sections: [{ id: "tcgrid_2", mostra_block_type: "card_grid", items: [] }],
    }

    expect(listRemovedRowIds(registry, post, before, after)).toEqual([
      "tcgrid_1",
      "tcard_1",
    ])
  })

  it("lists every row of a deleted document", () => {
    expect(listRemovedRowIds(registry, post, before, null)).toEqual([
      "tpost_1",
      "tcgrid_1",
      "tcard_1",
      "tcgrid_2",
    ])
  })

  it("lists nothing when the write kept every row", () => {
    expect(listRemovedRowIds(registry, post, before, before)).toEqual([])
  })
})
