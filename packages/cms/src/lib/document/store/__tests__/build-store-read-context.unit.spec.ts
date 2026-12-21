import { QueryContext } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildStoreReadContext } from "../build-store-read-context"
import { buildStoreSelection } from "../build-store-selection"

const registry = prepareRegistry(buildTestConfig())

/**
 * Builds the Query context of a post read of the fields Medusa resolved.
 *
 * @param fields - The resolved fields.
 * @returns The context.
 */
const buildContext = (fields: string[]) =>
  buildStoreReadContext(
    buildStoreSelection(registry, registry.collections.post, fields)
  )

describe("buildStoreReadContext", () => {
  it("keeps each relation the selection names to its published documents, once", () => {
    const context = buildContext(["tags.name", "tags.slug", "related_post.*"])

    expect(QueryContext.isQueryContext(context)).toBe(true)
    expect(context).toMatchObject({
      mostra: {
        populateWhere: {
          tags: { mostra_status: "published" },
          related_post: { mostra_status: "published" },
        },
      },
    })
  })

  it("builds no context for a key of ids read alone, so the read answers every id", () => {
    expect(buildContext(["title", "tag_ids"])).toBeUndefined()
  })

  it("builds no context for a path outside the relations, or one the selection leaves out", () => {
    expect(buildContext(["brand.name"])).toBeUndefined()
    expect(buildContext(["tags.posts.title"])).toBeUndefined()
    expect(buildContext([])).toBeUndefined()
  })
})
