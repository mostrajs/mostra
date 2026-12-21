import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildDocumentAreas } from "../build-document-areas"
import type { Registry } from "../../../registry/types/registry"

const registry = prepareRegistry(buildTestConfig())

/**
 * Builds a registry whose `sections` area allows card grids only, so its images with text are stale.
 *
 * @returns The registry.
 */
const buildRegistryWithoutImageTexts = (): Registry => {
  const config = buildTestConfig()
  config.collections[0].areas!.sections.blocks = ["card_grid"]

  return prepareRegistry(config)
}

/**
 * Builds a post as `query.graph` reads it, with one `sections` area row.
 *
 * @param area - The area row's block rows, under their relations.
 * @returns The post.
 */
const buildPost = (area: Record<string, unknown> = {}) => ({
  id: "tpost_1",
  title: "Soup",
  mostra_areas: [
    {
      id: "tarea_1",
      mostra_name: "sections",
      mostra_parent_id: null,
      post_id: "tpost_1",
      ...area,
    },
  ],
})

/**
 * Builds the areas of a post of the test registry.
 *
 * @param document - The post as read.
 * @returns The areas.
 */
const buildPostAreas = (document: Record<string, unknown>) =>
  buildDocumentAreas(registry, registry.collections.post, document)

describe("buildDocumentAreas", () => {
  it("orders an area's blocks by rank across block types, each with its type", () => {
    const areas = buildPostAreas(
      buildPost({
        card_grids: [
          {
            id: "tcgrid_2",
            title: "Cook",
            mostra_rank: 2,
            mostra_area_id: "tarea_1",
          },
          {
            id: "tcgrid_1",
            title: "Chop",
            mostra_rank: 0,
            mostra_area_id: "tarea_1",
          },
        ],
        image_texts: [
          {
            id: "timgtx_1",
            body: "Hot",
            mostra_rank: 1,
            mostra_area_id: "tarea_1",
          },
        ],
      })
    )

    expect(areas).toEqual({
      sections: [
        {
          id: "tcgrid_1",
          title: "Chop",
          mostra_rank: 0,
          mostra_area_id: "tarea_1",
          mostra_block_type: "card_grid",
          items: [],
        },
        {
          id: "timgtx_1",
          body: "Hot",
          mostra_rank: 1,
          mostra_area_id: "tarea_1",
          mostra_block_type: "image_text",
        },
        {
          id: "tcgrid_2",
          title: "Cook",
          mostra_rank: 2,
          mostra_area_id: "tarea_1",
          mostra_block_type: "card_grid",
          items: [],
        },
      ],
    })
  })

  it("orders blocks of equal rank by id", () => {
    const areas = buildPostAreas(
      buildPost({
        // A card is read after a card grid, but its id comes first.
        card_grids: [{ id: "tcgrid_b", mostra_rank: 0 }],
        cards: [{ id: "tcard_a", mostra_rank: 0 }],
      })
    )

    expect(areas.sections.map(({ id }) => id)).toEqual(["tcard_a", "tcgrid_b"])
  })

  it("serves an area without a row, or without blocks, as an empty list", () => {
    expect(buildPostAreas({ id: "tpost_1", mostra_areas: [] })).toEqual({
      sections: [],
    })
    expect(
      buildPostAreas(buildPost({ card_grids: [], image_texts: [] }))
    ).toEqual({
      sections: [],
    })
  })

  it("reads only the document's own areas, of a configured name", () => {
    const areas = buildPostAreas({
      id: "tpost_1",
      mostra_areas: [
        {
          id: "tarea_2",
          mostra_name: "sections",
          mostra_parent_id: "tcgrid_9",
          card_grids: [{ id: "tcgrid_nested", mostra_rank: 0 }],
        },
        {
          id: "tarea_3",
          mostra_name: "unknown",
          mostra_parent_id: null,
          card_grids: [{ id: "tcgrid_unknown", mostra_rank: 0 }],
        },
      ],
    })

    expect(areas).toEqual({ sections: [] })
  })

  it("ignores rows under a relation that is not a configured block type", () => {
    const areas = buildPostAreas(
      buildPost({ banners: [{ id: "tban_1", mostra_rank: 0 }] })
    )

    expect(areas).toEqual({ sections: [] })
  })

  it("marks a block whose type its area no longer allows", () => {
    const staleRegistry = buildRegistryWithoutImageTexts()

    const areas = buildDocumentAreas(
      staleRegistry,
      staleRegistry.collections.post,
      buildPost({
        card_grids: [{ id: "tcgrid_1", mostra_rank: 0 }],
        image_texts: [{ id: "timgtx_1", body: "Hot", mostra_rank: 1 }],
      })
    )

    expect(areas.sections).toEqual([
      {
        id: "tcgrid_1",
        mostra_rank: 0,
        mostra_block_type: "card_grid",
        items: [],
      },
      {
        id: "timgtx_1",
        body: "Hot",
        mostra_rank: 1,
        mostra_block_type: "image_text",
        mostra_allowed: false,
      },
    ])
  })

  it("puts each card grid's items under it, a card and a card grid inside a card grid in rank order, down the levels", () => {
    const areas = buildPostAreas({
      id: "tpost_1",
      mostra_areas: [
        {
          id: "tarea_1",
          mostra_name: "sections",
          mostra_parent_id: null,
          card_grids: [{ id: "tcgrid_1", mostra_rank: 0 }],
        },
        {
          id: "tarea_2",
          mostra_name: "items",
          mostra_parent_id: "tcgrid_1",
          cards: [{ id: "tcard_1", title: "Sharp knife", mostra_rank: 1 }],
          card_grids: [{ id: "tcgrid_2", mostra_rank: 0 }],
        },
        {
          id: "tarea_3",
          mostra_name: "items",
          mostra_parent_id: "tcgrid_2",
          cards: [{ id: "tcard_2", title: "Low heat", mostra_rank: 0 }],
        },
      ],
    })

    expect(areas.sections).toEqual([
      {
        id: "tcgrid_1",
        mostra_rank: 0,
        mostra_block_type: "card_grid",
        items: [
          {
            id: "tcgrid_2",
            mostra_rank: 0,
            mostra_block_type: "card_grid",
            items: [
              {
                id: "tcard_2",
                title: "Low heat",
                mostra_rank: 0,
                mostra_block_type: "card",
              },
            ],
          },
          {
            id: "tcard_1",
            title: "Sharp knife",
            mostra_rank: 1,
            mostra_block_type: "card",
          },
        ],
      },
    ])
  })

  it("keeps two card grids' items apart, though their areas share a name", () => {
    const areas = buildPostAreas({
      id: "tpost_1",
      mostra_areas: [
        {
          id: "tarea_1",
          mostra_name: "sections",
          mostra_parent_id: null,
          card_grids: [
            { id: "tcgrid_1", mostra_rank: 0 },
            { id: "tcgrid_2", mostra_rank: 1 },
          ],
        },
        {
          id: "tarea_2",
          mostra_name: "items",
          mostra_parent_id: "tcgrid_2",
          cards: [{ id: "tcard_1", mostra_rank: 0 }],
        },
      ],
    })

    expect(areas.sections.map(({ items }) => items)).toEqual([
      [],
      [{ id: "tcard_1", mostra_rank: 0, mostra_block_type: "card" }],
    ])
  })

  it("marks a block its area no longer allows", () => {
    const config = buildTestConfig()
    config.blocks![0].areas!.items.blocks = ["card"]
    const narrowed = prepareRegistry(config)

    const areas = buildDocumentAreas(narrowed, narrowed.collections.post, {
      id: "tpost_1",
      mostra_areas: [
        {
          id: "tarea_1",
          mostra_name: "sections",
          mostra_parent_id: null,
          card_grids: [{ id: "tcgrid_1", mostra_rank: 0 }],
        },
        {
          id: "tarea_2",
          mostra_name: "items",
          mostra_parent_id: "tcgrid_1",
          card_grids: [{ id: "tcgrid_2", mostra_rank: 0 }],
        },
      ],
    })

    expect(areas.sections[0].items).toEqual([
      {
        id: "tcgrid_2",
        mostra_rank: 0,
        mostra_block_type: "card_grid",
        items: [],
        mostra_allowed: false,
      },
    ])
  })

  it("reads no area past maxDepth", () => {
    const config = buildTestConfig()
    config.maxDepth = 1
    const shallow = prepareRegistry(config)

    const areas = buildDocumentAreas(shallow, shallow.collections.post, {
      id: "tpost_1",
      mostra_areas: [
        {
          id: "tarea_1",
          mostra_name: "sections",
          mostra_parent_id: null,
          card_grids: [{ id: "tcgrid_1", mostra_rank: 0 }],
        },
        {
          id: "tarea_2",
          mostra_name: "items",
          mostra_parent_id: "tcgrid_1",
          cards: [{ id: "tcard_1", mostra_rank: 0 }],
        },
      ],
    })

    expect(areas.sections).toEqual([
      { id: "tcgrid_1", mostra_rank: 0, mostra_block_type: "card_grid" },
    ])
  })
})
