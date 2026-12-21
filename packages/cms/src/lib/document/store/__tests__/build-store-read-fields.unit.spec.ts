import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildStoreReadFields } from "../build-store-read-fields"
import { buildStoreSelection } from "../build-store-selection"

const registry = prepareRegistry(buildTestConfig())

/**
 * Builds the fields Query reads for what the store answers of a post.
 *
 * @param fields - The fields Medusa resolved.
 * @returns The fields, sorted.
 */
const buildReadFields = (fields: string[]) =>
  buildStoreReadFields(
    registry,
    registry.collections.post,
    buildStoreSelection(registry, registry.collections.post, fields)
  ).sort()

describe("buildStoreReadFields", () => {
  it("reads only the columns selected and the paths handed on, without areas", () => {
    expect(buildReadFields(["title", "campaign.title"])).toEqual([
      "campaign.title",
      "id",
      "title",
    ])
  })

  it("reads the ids of a manyToMany whose key of ids is selected", () => {
    expect(buildReadFields(["title", "tag_ids"])).toEqual([
      "id",
      "tags.id",
      "title",
    ])
  })

  it("reads the columns selected of a relation's target, and its id once beside the key of ids", () => {
    expect(buildReadFields(["tag_ids", "tags.name"])).toEqual([
      "id",
      "tags.id",
      "tags.mostra_published_at",
      "tags.mostra_status",
      "tags.name",
      "tags.updated_at",
    ])
  })

  it("reads the area rows and, of each selected block type, only its selected columns and its place", () => {
    expect(
      buildReadFields([
        "sections.card_grid.title",
        "sections.card_grid.items.card.title",
      ])
    ).toEqual([
      "id",
      "mostra_areas.card_grids.id",
      "mostra_areas.card_grids.mostra_area_id",
      "mostra_areas.card_grids.mostra_rank",
      "mostra_areas.card_grids.title",
      "mostra_areas.cards.id",
      "mostra_areas.cards.mostra_area_id",
      "mostra_areas.cards.mostra_rank",
      "mostra_areas.cards.title",
      "mostra_areas.id",
      "mostra_areas.mostra_name",
      "mostra_areas.mostra_parent_id",
    ])
  })

  it("does not read a block type no path names", () => {
    expect(buildReadFields(["sections.image_text.image"])).not.toContain(
      "mostra_areas.card_grids.id"
    )
  })
})
