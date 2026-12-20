import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildRelationPlacements } from "../build-relation-placements"

const registry = prepareRegistry(buildTestConfig())

describe("buildRelationPlacements", () => {
  it("places the target's media and rich text fields for each relation, without areas", () => {
    const placements = buildRelationPlacements(
      registry,
      registry.collections.recipe
    )

    expect(Object.keys(placements).sort()).toEqual(
      Object.keys(registry.collections.recipe.relations).sort()
    )
    expect(placements.related_recipe).toEqual({
      mediaFields: [
        expect.objectContaining({ name: "cover" }),
        expect.objectContaining({ name: "gallery" }),
      ],
      richTextFields: [expect.objectContaining({ name: "summary" })],
      areas: [],
      blocks: [],
    })
    expect(placements.tags).toEqual({
      mediaFields: [],
      richTextFields: [],
      areas: [],
      blocks: [],
    })
  })
})
