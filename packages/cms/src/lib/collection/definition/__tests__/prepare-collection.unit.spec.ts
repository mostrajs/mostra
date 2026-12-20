import { buildTestConfig } from "../../../__tests__/fixtures"
import { findAreaModel } from "../../../area/model/find-area-model"
import { prepareAreaModel } from "../../../area/model/prepare-area-model"
import { prepareConfigContext } from "../../../registry/definition/prepare-config-context"
import { prepareCollection } from "../prepare-collection"

/**
 * Prepares one collection of the test config, as the registry does.
 *
 * @param slug - The collection's slug.
 * @returns The collection.
 */
const prepareTestCollection = (slug: string) => {
  const config = buildTestConfig()
  const { description } = prepareAreaModel(findAreaModel(config)!)
  const context = prepareConfigContext(config)
  const collection = config.collections.find((entry) => entry.slug === slug)!

  return prepareCollection(collection, description, context)
}

describe("prepareCollection", () => {
  describe("the columns the store answers", () => {
    it("answers the document's columns, its status, metadata and the public fields by default, for a model with metadata", () => {
      const { defaults } = prepareTestCollection("recipe").storeColumns

      expect(defaults.slice(0, 5)).toEqual([
        "id",
        "mostra_status",
        "mostra_published_at",
        "updated_at",
        "metadata",
      ])
      expect(defaults).toContain("title")
    })

    it("leaves metadata out for a model without it", () => {
      const { defaults } = prepareTestCollection("tag").storeColumns

      expect(defaults).toEqual(
        expect.arrayContaining(["id", "mostra_status", "name"])
      )
      expect(defaults).not.toContain("metadata")
    })

    it("allows the authorship beside the defaults, and never a hidden field", () => {
      const { defaults, allowed } = prepareTestCollection("recipe").storeColumns

      expect(allowed).toEqual([
        ...defaults,
        "mostra_created_by",
        "mostra_updated_by",
      ])
      expect(allowed).not.toContain("notes")
    })
  })
})
