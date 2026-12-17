import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { listStoredBlocks } from "../list-stored-blocks"

const registry = prepareRegistry(buildTestConfig())
const { recipe } = registry.collections

describe("listStoredBlocks", () => {
  it("lists the blocks at any depth, each with its path and its type from the registry", () => {
    const blocks = listStoredBlocks(registry, recipe, {
      id: "trec_1",
      sections: [
        {
          id: "tstep_1",
          mostra_block_type: "step",
          tips: [{ id: "ttip_1", mostra_block_type: "tip" }],
        },
      ],
    })
    const places = blocks.map(({ block, path, type }) => ({
      id: block.id,
      path,
      key: type?.key,
    }))

    expect(places).toEqual([
      { id: "tstep_1", path: "sections.0", key: "TestStep" },
      { id: "ttip_1", path: "sections.0.tips.0", key: "TestTip" },
    ])
  })

  it("lists nothing for a new document", () => {
    expect(listStoredBlocks(registry, recipe, undefined)).toEqual([])
  })
})
