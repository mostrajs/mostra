import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { listStoredBlocks } from "../list-stored-blocks"

const registry = prepareRegistry(buildTestConfig())
const { post } = registry.collections

describe("listStoredBlocks", () => {
  it("lists the blocks at any depth, each with its path and its type from the registry", () => {
    const blocks = listStoredBlocks(registry, post, {
      id: "tpost_1",
      sections: [
        {
          id: "tcgrid_1",
          mostra_block_type: "card_grid",
          items: [{ id: "tcard_1", mostra_block_type: "card" }],
        },
      ],
    })
    const places = blocks.map(({ block, path, type }) => ({
      id: block.id,
      path,
      key: type?.key,
    }))

    expect(places).toEqual([
      { id: "tcgrid_1", path: "sections.0", key: "TestCardGrid" },
      { id: "tcard_1", path: "sections.0.items.0", key: "TestCard" },
    ])
  })

  it("lists nothing for a new document", () => {
    expect(listStoredBlocks(registry, post, undefined)).toEqual([])
  })
})
