import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { findMissingRelations } from "../find-missing-relations"

const { collections } = prepareRegistry(buildTestConfig())
const { fields } = collections.settings

describe("findMissingRelations", () => {
  it("finds an id that names no live document, at its field", () => {
    expect(
      findMissingRelations(
        fields,
        { featured_recipe_id: "trec_gone" },
        { featured_recipe_id: [] }
      )
    ).toEqual([
      {
        path: "featured_recipe_id",
        message: 'The document "trec_gone" was not found',
      },
    ])
  })

  it("passes an id a live document holds, and a field left out or empty", () => {
    expect(
      findMissingRelations(
        fields,
        { featured_recipe_id: "trec_1" },
        { featured_recipe_id: ["trec_1"] }
      )
    ).toEqual([])
    expect(findMissingRelations(fields, { title: "Home" }, {})).toEqual([])
    expect(
      findMissingRelations(fields, { featured_recipe_id: null }, {})
    ).toEqual([])
  })

  it("finds each id of a manyToMany's list that names no live document", () => {
    expect(
      findMissingRelations(
        collections.recipe.fields,
        { tag_ids: ["ttag_1", "ttag_gone", "ttag_lost"] },
        { tag_ids: ["ttag_1"] }
      )
    ).toEqual([
      { path: "tag_ids", message: 'The document "ttag_gone" was not found' },
      { path: "tag_ids", message: 'The document "ttag_lost" was not found' },
    ])
  })

  it("passes an empty list", () => {
    expect(
      findMissingRelations(collections.recipe.fields, { tag_ids: [] }, {})
    ).toEqual([])
  })
})
