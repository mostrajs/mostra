import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import type { DocumentAreaRow } from "../../types/document-areas"
import { listLiveRowIds } from "../list-live-row-ids"

const registry = prepareRegistry(buildTestConfig())
const { post } = registry.collections

/**
 * Builds an area row of the post.
 *
 * @param overrides - The row's own columns and its blocks, under their relations.
 * @returns The row.
 */
const buildAreaRow = (
  overrides: Partial<DocumentAreaRow> = {}
): DocumentAreaRow => ({
  id: "tarea_1",
  mostra_name: "sections",
  mostra_parent_id: null,
  ...overrides,
})

describe("listLiveRowIds", () => {
  it("lists the document, its area rows and its blocks per model, a model without rows with no ids", () => {
    const live = listLiveRowIds(registry, post, {
      id: "tpost_1",
      mostra_areas: [
        buildAreaRow({ card_grids: [{ id: "tcgrid_1" }, { id: "tcgrid_2" }] }),
        buildAreaRow({
          id: "tarea_2",
          mostra_name: "items",
          mostra_parent_id: "tcgrid_1",
          card_grids: [{ id: "tcgrid_3" }],
          cards: [{ id: "tcard_1" }],
        }),
      ],
    })

    expect(live).toEqual([
      { serviceKey: "TestPost", ids: ["tpost_1"] },
      { serviceKey: "TestArea", ids: ["tarea_1", "tarea_2"] },
      { serviceKey: "TestCardGrid", ids: ["tcgrid_1", "tcgrid_2", "tcgrid_3"] },
      { serviceKey: "TestImageText", ids: [] },
      { serviceKey: "TestCard", ids: ["tcard_1"] },
      { serviceKey: "TestHero", ids: [] },
      { serviceKey: "TestText", ids: [] },
      { serviceKey: "TestAccordionItem", ids: [] },
    ])
  })

  it("lists the blocks of an area the config no longer has", () => {
    const live = listLiveRowIds(registry, post, {
      id: "tpost_1",
      sections: [],
      mostra_areas: [
        buildAreaRow({
          mostra_name: "aside",
          card_grids: [{ id: "tcgrid_1" }],
        }),
      ],
    })

    expect(live).toContainEqual({
      serviceKey: "TestCardGrid",
      ids: ["tcgrid_1"],
    })
  })

  it("lists the blocks nested past maxDepth", () => {
    const config = buildTestConfig()
    config.maxDepth = 1
    const shallow = prepareRegistry(config)

    const live = listLiveRowIds(shallow, shallow.collections.post, {
      id: "tpost_1",
      sections: [{ id: "tcgrid_1", mostra_block_type: "card_grid" }],
      mostra_areas: [
        buildAreaRow({ card_grids: [{ id: "tcgrid_1" }] }),
        buildAreaRow({
          id: "tarea_2",
          mostra_name: "items",
          mostra_parent_id: "tcgrid_1",
          cards: [{ id: "tcard_1" }],
        }),
      ],
    })

    expect(live).toContainEqual({ serviceKey: "TestCard", ids: ["tcard_1"] })
  })

  it("lists the document alone when its collection has no areas, as its area rows are not read", () => {
    const live = listLiveRowIds(registry, registry.collections.menu_link, {
      id: "tmlink_1",
    })

    expect(live).toEqual([{ serviceKey: "TestMenuLink", ids: ["tmlink_1"] }])
  })

  it("lists no ids when the document is no longer live", () => {
    const live = listLiveRowIds(registry, post, undefined)

    expect(live.flatMap(({ ids }) => ids)).toEqual([])
    expect(live.map(({ serviceKey }) => serviceKey)).toContain("TestPost")
  })
})
