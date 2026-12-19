import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildStoreSelection } from "../build-store-selection"

const registry = prepareRegistry(buildTestConfig())
const collection = registry.collections.recipe

/**
 * Builds what the store answers of a recipe.
 *
 * @param fields - The fields Medusa resolved.
 * @returns The selection.
 */
const buildSelection = (fields: string[]) =>
  buildStoreSelection(registry, collection, fields)

/** What a whole related recipe leaves out: its hidden field, its area, its key of ids and its authorship. */
const LEFT_OUT_OF_RELATED = [
  "notes",
  "sections",
  "tag_ids",
  "mostra_created_by",
  "mostra_updated_by",
]

/** A whole step at the last level the test config nests: its heading, and no areas. */
const STEP_AT_DEPTH = { fields: ["heading"], areas: {} }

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
      buildSelection(["sections.step.heading", "sections.step.tips.tip.text"])
        .areas
    ).toEqual({
      sections: {
        step: {
          fields: ["heading"],
          areas: {
            tips: { tip: { fields: ["text"], areas: {} } },
          },
        },
      },
    })
  })

  it("selects a block type whole, as Medusa resolves sections.callout.*", () => {
    expect(buildSelection(["sections.callout.*"]).areas).toEqual({
      sections: {
        callout: { fields: ["body", "image"], areas: {} },
      },
    })
  })

  it("selects an area whole, every type it allows with its areas down to maxDepth", () => {
    const sections = buildSelection(["sections.*"]).areas.sections

    expect(Object.keys(sections)).toEqual(["step", "callout"])
    expect(sections.step.areas.tips.tip).toEqual({
      fields: ["text", "block_type"],
      areas: {},
    })

    // Levels 1 to 4: steps in tips in steps, the fourth without areas.
    let step = sections.step
    for (let level = 1; level < registry.maxDepth; level++) {
      step = step.areas.tips.step
    }
    expect(step).toEqual(STEP_AT_DEPTH)
  })

  it("leaves out a hidden column and a path the area does not allow", () => {
    expect(
      buildSelection(["notes", "sections.heading", "sections.tip.text"])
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
      "related_recipe.mostra_updated_by",
    ])

    expect(selection.columns).toEqual(["id", "mostra_created_by"])
    expect(selection.relations.related_recipe).toContain("mostra_updated_by")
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

  it("selects a whole related recipe without its hidden field, its area, its key of ids or its authorship", () => {
    const [columns] = Object.values(
      buildSelection(["related_recipe.*"]).relations
    )

    expect(columns).toEqual(
      expect.arrayContaining(["cover", "summary", "related_recipe_id"])
    )
    expect(
      columns.filter((column) => LEFT_OUT_OF_RELATED.includes(column))
    ).toEqual([])
  })

  it("leaves out a path to a column the store does not answer of a target, or deeper than one", () => {
    expect(
      buildSelection([
        "related_recipe.notes",
        "related_recipe.sections",
        "related_recipe.tag_ids",
        "tags.recipes.title",
      ])
    ).toEqual({ columns: ["id"], areas: {}, relations: {}, paths: [] })
  })

  it("leaves out every path to a target out of the store", () => {
    const config = buildTestConfig()
    const collections = config.collections.map((entry) =>
      entry.slug === "tag" ? { ...entry, store: false as const } : entry
    )
    const withoutStore = prepareRegistry({ ...config, collections })

    expect(
      buildStoreSelection(withoutStore, withoutStore.collections.recipe, [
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
      buildStoreSelection(registry, registry.collections.tag, [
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
