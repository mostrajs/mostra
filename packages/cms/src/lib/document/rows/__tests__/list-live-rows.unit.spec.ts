import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import type { DocumentAreaRow } from "../../types/document-areas"
import { listLiveRows } from "../list-live-rows"

const registry = prepareRegistry(buildTestConfig())
const { recipe } = registry.collections

/**
 * Builds an area row of the recipe.
 *
 * @param overrides - The row's own columns and its blocks, under their relations.
 * @returns The row.
 */
const buildAreaRow = (
  overrides: Partial<DocumentAreaRow> = {}
): DocumentAreaRow => ({
  id: "tsec_1",
  mostra_name: "sections",
  mostra_parent_id: null,
  ...overrides,
})

describe("listLiveRows", () => {
  it("lists the document, its area rows and its blocks per model, a model without rows with no ids", () => {
    const live = listLiveRows(registry, recipe, {
      id: "trec_1",
      mostra_areas: [
        buildAreaRow({ steps: [{ id: "tstep_1" }, { id: "tstep_2" }] }),
        buildAreaRow({
          id: "tsec_2",
          mostra_name: "tips",
          mostra_parent_id: "tstep_1",
          steps: [{ id: "tstep_3" }],
          tips: [{ id: "ttip_1" }],
        }),
      ],
    })

    expect(live).toEqual([
      { key: "TestRecipe", ids: ["trec_1"] },
      { key: "TestSection", ids: ["tsec_1", "tsec_2"] },
      { key: "TestStep", ids: ["tstep_1", "tstep_2", "tstep_3"] },
      { key: "TestCallout", ids: [] },
      { key: "TestTip", ids: ["ttip_1"] },
    ])
  })

  it("lists the blocks of an area the config no longer has", () => {
    const live = listLiveRows(registry, recipe, {
      id: "trec_1",
      sections: [],
      mostra_areas: [
        buildAreaRow({ mostra_name: "aside", steps: [{ id: "tstep_1" }] }),
      ],
    })

    expect(live).toContainEqual({ key: "TestStep", ids: ["tstep_1"] })
  })

  it("lists the blocks nested past maxDepth", () => {
    const config = buildTestConfig()
    config.maxDepth = 1
    const shallow = prepareRegistry(config)

    const live = listLiveRows(shallow, shallow.collections.recipe, {
      id: "trec_1",
      sections: [{ id: "tstep_1", mostra_block_type: "step" }],
      mostra_areas: [
        buildAreaRow({ steps: [{ id: "tstep_1" }] }),
        buildAreaRow({
          id: "tsec_2",
          mostra_name: "tips",
          mostra_parent_id: "tstep_1",
          tips: [{ id: "ttip_1" }],
        }),
      ],
    })

    expect(live).toContainEqual({ key: "TestTip", ids: ["ttip_1"] })
  })

  it("lists the document alone when its collection has no areas, as its area rows are not read", () => {
    const live = listLiveRows(registry, registry.collections.settings_link, {
      id: "tlink_1",
    })

    expect(live).toEqual([{ key: "TestSettingsLink", ids: ["tlink_1"] }])
  })

  it("lists no ids when the document is no longer live", () => {
    const live = listLiveRows(registry, recipe, undefined)

    expect(live.flatMap(({ ids }) => ids)).toEqual([])
    expect(live.map(({ key }) => key)).toContain("TestRecipe")
  })
})
