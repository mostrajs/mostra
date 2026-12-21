import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildStoreSelection } from "../build-store-selection"

const registry = prepareRegistry(buildTestConfig())
const collection = registry.collections.post

/**
 * Builds what the store answers of a post.
 *
 * @param fields - The fields Medusa resolved.
 * @returns The selection.
 */
const buildSelection = (fields: string[]) =>
  buildStoreSelection(registry, collection, fields)

/** What a whole related post leaves out: its hidden field, its area, its key of ids and its authorship. */
const LEFT_OUT_OF_RELATED = [
  "notes",
  "sections",
  "tag_ids",
  "mostra_created_by",
  "mostra_updated_by",
]

/** A whole card grid at the last level the test config nests: its title, and no areas. */
const CARD_GRID_AT_DEPTH = { fields: ["title"], areas: {} }

describe("buildStoreSelection", () => {
  it("takes the document's public columns, id always", () => {
    expect(
      buildSelection(["title", "metadata", "mostra_published_at"])
    ).toEqual({
      columns: ["id", "title", "metadata", "mostra_published_at"],
      areas: {},
      relations: {},
      paths: [],
    })
  })

  it("selects a block field, and a field inside a block's area", () => {
    expect(
      buildSelection([
        "sections.card_grid.title",
        "sections.card_grid.items.card.title",
      ]).areas
    ).toEqual({
      sections: {
        card_grid: {
          fields: ["title"],
          areas: {
            items: { card: { fields: ["title"], areas: {} } },
          },
        },
      },
    })
  })

  it("selects a block type whole, as Medusa resolves sections.image_text.*", () => {
    expect(buildSelection(["sections.image_text.*"]).areas).toEqual({
      sections: {
        image_text: { fields: ["body", "image"], areas: {} },
      },
    })
  })

  it("selects an area whole, every type it allows with its areas down to maxDepth", () => {
    const sections = buildSelection(["sections.*"]).areas.sections

    expect(Object.keys(sections)).toEqual(["card_grid", "image_text"])
    expect(sections.card_grid.areas.items.card).toEqual({
      fields: ["title", "block_type"],
      areas: {},
    })

    // Levels 1 to 4: card grids in items in card grids, the fourth without areas.
    let cardGrid = sections.card_grid
    for (let level = 1; level < registry.maxDepth; level++) {
      cardGrid = cardGrid.areas.items.card_grid
    }
    expect(cardGrid).toEqual(CARD_GRID_AT_DEPTH)
  })

  it("leaves out a hidden column and a path the area does not allow", () => {
    expect(
      buildSelection(["notes", "sections.title", "sections.card.title"])
    ).toEqual({
      columns: ["id"],
      areas: { sections: {} },
      relations: {},
      paths: [],
    })
  })

  it("hands on any other path as it is", () => {
    expect(
      buildSelection(["campaign", "campaign.title", "campaign.*"]).paths
    ).toEqual(["campaign", "campaign.title", "campaign.*"])
  })

  it("selects a column of a relation's target beside its id, status, publish date and update", () => {
    expect(buildSelection(["tags.name", "tags.slug"]).relations).toEqual({
      tags: [
        "id",
        "mostra_status",
        "mostra_published_at",
        "updated_at",
        "name",
        "slug",
      ],
    })
  })

  it("selects the authorship of a document and of a related document only when a path names it", () => {
    const selection = buildSelection([
      "mostra_created_by",
      "related_post.mostra_updated_by",
    ])

    expect(selection.columns).toEqual(["id", "mostra_created_by"])
    expect(selection.relations.related_post).toContain("mostra_updated_by")
  })

  it.each([["tags"], ["tags.*"]])(
    "selects the columns the store answers of a target by default for %s",
    (field) => {
      expect(buildSelection([field]).relations).toEqual({
        tags: [
          "id",
          "mostra_status",
          "mostra_published_at",
          "updated_at",
          "name",
          "slug",
          "description",
        ],
      })
    }
  )

  it("selects a whole related post without its hidden field, its area, its key of ids or its authorship", () => {
    const [columns] = Object.values(
      buildSelection(["related_post.*"]).relations
    )

    expect(columns).toEqual(
      expect.arrayContaining(["cover", "body", "related_post_id"])
    )
    expect(
      columns.filter((column) => LEFT_OUT_OF_RELATED.includes(column))
    ).toEqual([])
  })

  it("leaves out a path to a column the store does not answer of a target, or deeper than one", () => {
    expect(
      buildSelection([
        "related_post.notes",
        "related_post.sections",
        "related_post.tag_ids",
        "tags.posts.title",
      ])
    ).toEqual({ columns: ["id"], areas: {}, relations: {}, paths: [] })
  })

  it("leaves out every path to a target out of the store", () => {
    const config = buildTestConfig()
    const collections = config.collections.map((entry) =>
      entry.slug === "post_tag" ? { ...entry, store: false as const } : entry
    )
    const withoutStore = prepareRegistry({ ...config, collections })

    expect(
      buildStoreSelection(withoutStore, withoutStore.collections.post, [
        "tags",
        "tags.name",
      ])
    ).toEqual({ columns: ["id"], areas: {}, relations: {}, paths: [] })
  })

  it("hands on a path named after a key of an object's prototype", () => {
    expect(buildSelection(["constructor.name"]).paths).toEqual([
      "constructor.name",
    ])
  })

  it("takes no metadata column for a model without one, and hands it on as any other path", () => {
    expect(
      buildStoreSelection(registry, registry.collections.post_tag, [
        "name",
        "metadata",
      ])
    ).toEqual({
      columns: ["id", "name"],
      areas: {},
      relations: {},
      paths: ["metadata"],
    })
  })
})
