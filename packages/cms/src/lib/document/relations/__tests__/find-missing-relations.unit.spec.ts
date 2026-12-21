import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { findMissingRelations } from "../find-missing-relations"

const { collections } = prepareRegistry(buildTestConfig())
const { fields } = collections.site_settings

describe("findMissingRelations", () => {
  it("finds an id that names no live document, at its field", () => {
    expect(
      findMissingRelations(
        fields,
        { featured_post_id: "tpost_gone" },
        { featured_post_id: [] }
      )
    ).toEqual([
      {
        path: "featured_post_id",
        message: 'The document "tpost_gone" was not found',
      },
    ])
  })

  it("passes an id a live document holds, and a field left out or empty", () => {
    expect(
      findMissingRelations(
        fields,
        { featured_post_id: "tpost_1" },
        { featured_post_id: ["tpost_1"] }
      )
    ).toEqual([])
    expect(findMissingRelations(fields, { title: "Home" }, {})).toEqual([])
    expect(
      findMissingRelations(fields, { featured_post_id: null }, {})
    ).toEqual([])
  })

  it("finds each id of a manyToMany's list that names no live document", () => {
    expect(
      findMissingRelations(
        collections.post.fields,
        { tag_ids: ["tptag_1", "tptag_gone", "tptag_lost"] },
        { tag_ids: ["tptag_1"] }
      )
    ).toEqual([
      { path: "tag_ids", message: 'The document "tptag_gone" was not found' },
      { path: "tag_ids", message: 'The document "tptag_lost" was not found' },
    ])
  })

  it("passes an empty list", () => {
    expect(
      findMissingRelations(collections.post.fields, { tag_ids: [] }, {})
    ).toEqual([])
  })
})
