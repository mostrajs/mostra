import { QueryContext } from "@medusajs/framework/utils"
import type { StoreSelection } from "../../types/store-selection"
import { buildStoreReadContext } from "../build-store-read-context"

/** A recipe's relations to the registered collections. */
const collection = {
  relations: {
    tags: { type: "manyToMany" as const, target: "tag" },
    related_recipe: { type: "belongsTo" as const, target: "recipe" },
  },
}

/**
 * Builds a selection of the document's id and the paths given.
 *
 * @param paths - The selection's paths.
 * @returns The selection.
 */
const buildSelection = (paths: string[]): StoreSelection => ({
  columns: ["id"],
  areas: {},
  paths,
})

describe("buildStoreReadContext", () => {
  it("keeps each relation a path goes through to its published documents, once", () => {
    const context = buildStoreReadContext(
      collection,
      buildSelection(["tags.name", "tags.slug", "related_recipe.*"])
    )

    expect(QueryContext.isQueryContext(context)).toBe(true)
    expect(context).toMatchObject({
      mostra: {
        populateWhere: {
          tags: { mostra_status: "published" },
          related_recipe: { mostra_status: "published" },
        },
      },
    })
  })

  it("builds no context when no path goes through a relation to a collection", () => {
    expect(
      buildStoreReadContext(collection, buildSelection(["brand.name"]))
    ).toBeUndefined()
    expect(
      buildStoreReadContext(collection, buildSelection([]))
    ).toBeUndefined()
  })
})
