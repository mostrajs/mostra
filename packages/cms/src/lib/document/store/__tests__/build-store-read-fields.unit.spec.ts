import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildStoreReadFields } from "../build-store-read-fields"
import { buildStoreSelection } from "../build-store-selection"

const registry = prepareRegistry(buildTestConfig())

/**
 * Builds the fields Query reads for what the store answers of a recipe.
 *
 * @param fields - The fields Medusa resolved.
 * @returns The fields, sorted.
 */
const buildReadFields = (fields: string[]) =>
  buildStoreReadFields(
    registry,
    registry.collections.recipe,
    buildStoreSelection(registry, registry.collections.recipe, fields)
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
      buildReadFields(["sections.step.heading", "sections.step.tips.tip.text"])
    ).toEqual([
      "id",
      "mostra_areas.id",
      "mostra_areas.mostra_name",
      "mostra_areas.mostra_parent_id",
      "mostra_areas.steps.heading",
      "mostra_areas.steps.id",
      "mostra_areas.steps.mostra_area_id",
      "mostra_areas.steps.mostra_rank",
      "mostra_areas.tips.id",
      "mostra_areas.tips.mostra_area_id",
      "mostra_areas.tips.mostra_rank",
      "mostra_areas.tips.text",
    ])
  })

  it("does not read a block type no path names", () => {
    expect(buildReadFields(["sections.callout.image"])).not.toContain(
      "mostra_areas.steps.id"
    )
  })
})
