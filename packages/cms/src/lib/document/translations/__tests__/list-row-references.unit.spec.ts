import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { listRowReferences } from "../list-row-references"

describe("listRowReferences", () => {
  const registry = prepareRegistry(buildTestConfig())
  const post = registry.collections.post

  it("lists the document, then its blocks at any depth, each with its reference", () => {
    const document = {
      id: "tpost_1",
      title: "Soup",
      sections: [
        {
          id: "tcgrid_1",
          mostra_block_type: "card_grid",
          items: [{ id: "tcard_1", mostra_block_type: "card" }],
        },
        { id: "tcgrid_2", mostra_block_type: "card_grid", items: [] },
      ],
    }

    expect(listRowReferences(registry, post, document)).toEqual([
      { id: "tpost_1", reference: "test_post" },
      { id: "tcgrid_1", reference: "test_card_grid" },
      { id: "tcard_1", reference: "test_card" },
      { id: "tcgrid_2", reference: "test_card_grid" },
    ])
  })

  it("lists the document alone when it has no blocks", () => {
    expect(listRowReferences(registry, post, { id: "tpost_1" })).toEqual([
      { id: "tpost_1", reference: "test_post" },
    ])
  })

  it("leaves out a block whose type the registry no longer has", () => {
    const document = {
      id: "tpost_1",
      sections: [{ id: "tgone_1", mostra_block_type: "gone" }],
    }

    expect(listRowReferences(registry, post, document)).toEqual([
      { id: "tpost_1", reference: "test_post" },
    ])
  })
})
