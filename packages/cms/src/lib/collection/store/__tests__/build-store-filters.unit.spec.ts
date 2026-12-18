import type { Field, FieldKind } from "../../../field/types/field"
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
    { ...buildField("title", "text"), store: undefined },
  ],
  idsKeyRelations: { tag_ids: "tags" },
}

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
  ])("turns %s into its operator", (_label, filters, expected) => {
    expect(buildStoreFilters(COLLECTION, filters)).toEqual(expected)
  })

  it("takes one value as a list of one", () => {
    expect(
      buildStoreFilters(COLLECTION, { tag_ids: "ttag_1", status: "tested" })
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

    expect(buildStoreFilters(COLLECTION, filters)).toEqual(filters)
  })

  it("builds no filter from no values", () => {
    expect(buildStoreFilters(COLLECTION)).toEqual({})
  })
})
