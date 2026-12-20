import type { Field, FieldKind } from "../../../field/admin-shared/types/field"
import { buildStoreFilters } from "../build-store-filters"

/**
 * Builds a filterable field as the registry projects it.
 *
 * @param name - The field's column, or its key of ids.
 * @param kind - The field's kind.
 * @param multiple - Whether it holds several values.
 * @returns The field.
 */
const buildField = (name: string, kind: FieldKind, multiple?: true): Field => ({
  name,
  kind,
  label: name,
  searchable: false,
  nullable: true,
  multiple,
  store: { filterable: true },
})

/** A collection with a filterable field of each kind, a `manyToMany` among them, and a title. */
const COLLECTION = {
  fields: [
    buildField("vegan", "boolean"),
    buildField("related_recipe_id", "relationship"),
    buildField("tag_ids", "relationship", true),
    buildField("status", "select"),
    buildField("cuisine", "combobox"),
    buildField("diets", "combobox", true),
    buildField("labels", "text_list"),
    buildField("cooked_at", "date"),
    { ...buildField("title", "text"), store: undefined },
  ],
  idsKeyRelations: { tag_ids: "tags" },
  relations: { tags: { type: "manyToMany" as const, target: "tag" } },
}

/** A tag with a filterable select, on the other side of the recipe's tags. */
const TAG = {
  fields: [buildField("kind", "select")],
  idsKeyRelations: {},
  relations: { recipes: { type: "manyToMany" as const, target: "recipe" } },
}

/** The collections a relation's object reaches. */
const COLLECTIONS = { recipe: COLLECTION, tag: TAG }

describe("buildStoreFilters", () => {
  it.each<[string, Record<string, unknown>, Record<string, unknown>]>([
    [
      "a belongsTo's ids",
      { related_recipe_id: ["trec_1", "trec_2"] },
      { related_recipe_id: { $in: ["trec_1", "trec_2"] } },
    ],
    [
      "a manyToMany's ids through its relation",
      { tag_ids: ["ttag_1", "ttag_2"] },
      { tags: { id: { $in: ["ttag_1", "ttag_2"] } } },
    ],
    [
      "a select's values",
      { status: ["tested"] },
      { status: { $in: ["tested"] } },
    ],
    [
      "a combobox's values",
      { cuisine: ["thai"] },
      { cuisine: { $in: ["thai"] } },
    ],
    [
      "a multiple combobox's values",
      { diets: ["vegan", "keto"] },
      { diets: { $overlap: ["vegan", "keto"] } },
    ],
    [
      "a text_list's values",
      { labels: ["quick"] },
      { labels: { $overlap: ["quick"] } },
    ],
    [
      "a date's values",
      { cooked_at: ["2026-11-01"] },
      { cooked_at: { $in: ["2026-11-01"] } },
    ],
  ])("turns %s into its operator", (_label, filters, expected) => {
    expect(buildStoreFilters(COLLECTIONS, "recipe", filters)).toEqual(expected)
  })

  it("takes one value as a list of one", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "recipe", {
        tag_ids: "ttag_1",
        status: "tested",
      })
    ).toEqual({
      tags: { id: { $in: ["ttag_1"] } },
      status: { $in: ["tested"] },
    })
  })

  it("passes a boolean, an operator of the caller's own and a key that is no filterable field as they are", () => {
    const filters = {
      vegan: false,
      status: { $ne: "draft" },
      title: "Soup",
      id: ["trec_1"],
    }

    expect(buildStoreFilters(COLLECTIONS, "recipe", filters)).toEqual(filters)
  })

  it("passes a date's operators as they are", () => {
    const filters = {
      cooked_at: { $gte: "2026-11-01", $lt: "2026-12-01" },
    }

    expect(buildStoreFilters(COLLECTIONS, "recipe", filters)).toEqual(filters)
  })

  it("builds each item of $and and $or as the top level", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "recipe", {
        $or: [{ vegan: true }, { tag_ids: ["ttag_1"] }],
        $and: [{ status: "tested" }],
      })
    ).toEqual({
      $or: [{ vegan: true }, { tags: { id: { $in: ["ttag_1"] } } }],
      $and: [{ status: { $in: ["tested"] } }],
    })
  })

  it("leaves out an item of $or that the schema emptied, and $or without an item", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "recipe", {
        $or: [{}, { status: "tested" }],
        $and: [{}],
      })
    ).toEqual({ $or: [{ status: { $in: ["tested"] } }] })
  })

  it("builds a relation's object with its target's filters, its documents published and not deleted over the caller's value", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "recipe", {
        tags: {
          id: { $exists: true },
          kind: "diet",
          mostra_status: "draft",
        },
      })
    ).toEqual({
      tags: {
        id: { $exists: true },
        kind: { $in: ["diet"] },
        mostra_status: "published",
        deleted_at: null,
      },
    })
  })

  it("builds a relation's object inside $or", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "tag", {
        $or: [{ recipes: { vegan: true } }, { kind: "diet" }],
      })
    ).toEqual({
      $or: [
        {
          recipes: {
            vegan: true,
            mostra_status: "published",
            deleted_at: null,
          },
        },
        { kind: { $in: ["diet"] } },
      ],
    })
  })

  it("joins with $and a key of ids and the relation's object, which both filter the relation", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "recipe", {
        tag_ids: ["ttag_1"],
        tags: { id: { $exists: true } },
        $and: [{ vegan: true }],
      })
    ).toEqual({
      tags: { id: { $in: ["ttag_1"] } },
      $and: [
        { vegan: true },
        {
          tags: {
            id: { $exists: true },
            mostra_status: "published",
            deleted_at: null,
          },
        },
      ],
    })
  })

  it("builds no filter from no values", () => {
    expect(buildStoreFilters(COLLECTIONS, "recipe")).toEqual({})
  })
})
