import type { Field, FieldKind } from "../../../field/admin-shared/types/field"
import { buildStoreFilters } from "../build-store-filters"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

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
  translatable: false,
  nullable: true,
  multiline: false,
  multiple,
  store: { filterable: true },
})

/** A collection with a filterable field of each kind, a `manyToMany` among them, and a title. */
const COLLECTION = {
  fields: [
    buildField("featured", FieldType.BOOLEAN),
    buildField("related_post_id", FieldType.RELATIONSHIP),
    buildField("tag_ids", FieldType.RELATIONSHIP, true),
    buildField("status", FieldType.SELECT),
    buildField("topic", FieldType.COMBOBOX),
    buildField("audiences", FieldType.COMBOBOX, true),
    buildField("keywords", FieldType.TEXT_LIST),
    buildField("published_on", FieldType.DATE),
    { ...buildField("title", FieldType.TEXT), store: undefined },
  ],
  idsKeyRelations: { tag_ids: "tags" },
  relations: { tags: { type: "manyToMany" as const, collection: "post_tag" } },
}

/** A tag with a filterable select, on the other side of the post's tags. */
const TAG = {
  fields: [buildField("kind", FieldType.SELECT)],
  idsKeyRelations: {},
  relations: { posts: { type: "manyToMany" as const, collection: "post" } },
}

/** The collections a relation's object reaches. */
const COLLECTIONS = { post: COLLECTION, post_tag: TAG }

describe("buildStoreFilters", () => {
  it.each<[string, Record<string, unknown>, Record<string, unknown>]>([
    [
      "a belongsTo's ids",
      { related_post_id: ["tpost_1", "tpost_2"] },
      { related_post_id: { $in: ["tpost_1", "tpost_2"] } },
    ],
    [
      "a manyToMany's ids through its relation",
      { tag_ids: ["tptag_1", "tptag_2"] },
      { tags: { id: { $in: ["tptag_1", "tptag_2"] } } },
    ],
    [
      "a select's values",
      { status: ["reviewed"] },
      { status: { $in: ["reviewed"] } },
    ],
    ["a combobox's values", { topic: ["news"] }, { topic: { $in: ["news"] } }],
    [
      "a multiple combobox's values",
      { audiences: ["editors", "readers"] },
      { audiences: { $overlap: ["editors", "readers"] } },
    ],
    [
      "a text_list's values",
      { keywords: ["launch"] },
      { keywords: { $overlap: ["launch"] } },
    ],
    [
      "a date's values",
      { published_on: ["2026-11-01"] },
      { published_on: { $in: ["2026-11-01"] } },
    ],
  ])("turns %s into its operator", (_label, filters, expected) => {
    expect(buildStoreFilters(COLLECTIONS, "post", filters)).toEqual(expected)
  })

  it("takes one value as a list of one", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "post", {
        tag_ids: "tptag_1",
        status: "reviewed",
      })
    ).toEqual({
      tags: { id: { $in: ["tptag_1"] } },
      status: { $in: ["reviewed"] },
    })
  })

  it("passes a boolean, an operator of the caller's own and a key that is no filterable field as they are", () => {
    const filters = {
      featured: false,
      status: { $ne: "draft" },
      title: "Welcome",
      id: ["tpost_1"],
    }

    expect(buildStoreFilters(COLLECTIONS, "post", filters)).toEqual(filters)
  })

  it("passes a date's operators as they are", () => {
    const filters = {
      published_on: { $gte: "2026-11-01", $lt: "2026-12-01" },
    }

    expect(buildStoreFilters(COLLECTIONS, "post", filters)).toEqual(filters)
  })

  it("builds each item of $and and $or as the top level", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "post", {
        $or: [{ featured: true }, { tag_ids: ["tptag_1"] }],
        $and: [{ status: "reviewed" }],
      })
    ).toEqual({
      $or: [{ featured: true }, { tags: { id: { $in: ["tptag_1"] } } }],
      $and: [{ status: { $in: ["reviewed"] } }],
    })
  })

  it("leaves out an item of $or that the schema emptied, and $or without an item", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "post", {
        $or: [{}, { status: "reviewed" }],
        $and: [{}],
      })
    ).toEqual({ $or: [{ status: { $in: ["reviewed"] } }] })
  })

  it("builds a relation's object with its target's filters, its documents published and not deleted over the caller's value", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "post", {
        tags: {
          id: { $exists: true },
          kind: "series",
          mostra_status: "draft",
        },
      })
    ).toEqual({
      tags: {
        id: { $exists: true },
        kind: { $in: ["series"] },
        mostra_status: "published",
        deleted_at: null,
      },
    })
  })

  it("builds a relation's object inside $or", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "post_tag", {
        $or: [{ posts: { featured: true } }, { kind: "series" }],
      })
    ).toEqual({
      $or: [
        {
          posts: {
            featured: true,
            mostra_status: "published",
            deleted_at: null,
          },
        },
        { kind: { $in: ["series"] } },
      ],
    })
  })

  it("joins with $and a key of ids and the relation's object, which both filter the relation", () => {
    expect(
      buildStoreFilters(COLLECTIONS, "post", {
        tag_ids: ["tptag_1"],
        tags: { id: { $exists: true } },
        $and: [{ featured: true }],
      })
    ).toEqual({
      tags: { id: { $in: ["tptag_1"] } },
      $and: [
        { featured: true },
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
    expect(buildStoreFilters(COLLECTIONS, "post")).toEqual({})
  })
})
