import {
  prepareListQuery,
  prepareRetrieveQuery,
} from "@medusajs/framework/http"
import { buildTestConfig } from "../../../__tests__/fixtures"
import type { Field } from "../../../field/types/field"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { prepareStoreQuery } from "../prepare-store-query"
import type { StoreQueryInput, StoreRouteQuery } from "../../types/store-query"
import type { Config } from "../../../config/types/config"

/**
 * Builds a field as the registry projects it.
 *
 * @param name - The field's column.
 * @param hidden - Whether the store leaves it out.
 * @returns The field.
 */
const buildField = (name: string, hidden?: true): Field => ({
  name,
  kind: "text",
  label: name,
  searchable: false,
  nullable: true,
  ...(hidden && { store: { hidden } }),
})

/** The collection's fields: a title, a slug and a hidden note. */
const FIELDS = [
  buildField("title"),
  buildField("slug"),
  buildField("notes", true),
]

/** The columns the store answers by default for those fields, on a model with `metadata`. */
const STORE_DEFAULTS = [
  "id",
  "mostra_status",
  "mostra_published_at",
  "updated_at",
  "metadata",
  "title",
  "slug",
]

/**
 * A collection of a title, a slug, a hidden note, `metadata` and an area of steps and callouts; a step
 * has a heading, a hidden note, and tips that hold tips and steps; documents nest two levels.
 */
const INPUT: StoreQueryInput = {
  fields: FIELDS,
  columns: {
    defaults: STORE_DEFAULTS,
    allowed: [...STORE_DEFAULTS, "mostra_created_by", "mostra_updated_by"],
  },
  areas: [{ name: "sections", label: "Sections", blocks: ["step", "callout"] }],
  blocks: {
    step: {
      slug: "step",
      fields: [buildField("heading"), buildField("note", true)],
      areas: [{ name: "tips", label: "Tips", blocks: ["tip", "step"] }],
    },
    callout: { slug: "callout", fields: [buildField("body")], areas: [] },
    tip: { slug: "tip", fields: [buildField("text")], areas: [] },
  },
  maxDepth: 2,
  relations: {},
}

/**
 * Runs a route's query as `validateAndTransformQuery` does: its schema, then Medusa's own preparation.
 *
 * @param route - The route's query.
 * @param query - The request's query.
 * @returns The fields and the pagination Medusa prepares.
 */
const prepareQuery = async (
  { schema, config }: StoreRouteQuery,
  query: Record<string, unknown> = {}
) => {
  const validated = schema.parse(query) as Record<string, unknown>
  const { remoteQueryConfig } = config.isList
    ? await prepareListQuery(validated, config)
    : await prepareRetrieveQuery(validated, config)

  return {
    fields: [...remoteQueryConfig.fields].sort(),
    pagination: remoteQueryConfig.pagination,
  }
}

/**
 * Builds a test config whose recipe collection has the given `store` config.
 *
 * @param store - The collection's `store` config.
 * @returns The config.
 */
const buildConfigWithStore = (
  store: Config["collections"][number]["store"]
) => {
  const config = buildTestConfig()
  config.collections[0].store = store
  return config
}

const PATH = 'collection "recipe"'

describe("prepareStoreQuery", () => {
  const { list, retrieve } = prepareStoreQuery(INPUT, undefined, PATH)

  it("answers a list's public columns, 20 from the first, without the areas or a hidden field", async () => {
    expect(await prepareQuery(list)).toEqual({
      fields: [
        "id",
        "metadata",
        "mostra_published_at",
        "mostra_status",
        "slug",
        "title",
        "updated_at",
      ],
      pagination: { skip: 0, take: 20, order: undefined },
    })
  })

  it("answers a single document's public columns with its areas by name", async () => {
    expect((await prepareQuery(retrieve)).fields).toEqual([
      "id",
      "metadata",
      "mostra_published_at",
      "mostra_status",
      "sections",
      "slug",
      "title",
      "updated_at",
    ])
  })

  it("lets a client select an area's blocks by type and field, through a block's areas", async () => {
    expect(
      (
        await prepareQuery(retrieve, {
          fields:
            "sections.step.heading,sections.callout.*,sections.step.tips.tip.text",
        })
      ).fields
    ).toEqual([
      "id",
      "sections.callout.*",
      "sections.step.heading",
      "sections.step.tips.tip.text",
    ])
  })

  it("leaves out a block path without a type, a hidden block field, and one past the depth", async () => {
    expect(
      (
        await prepareQuery(retrieve, {
          fields:
            "sections.heading,sections.step.note,sections.step.tips.step.tips.tip.text",
        })
      ).fields
    ).toEqual(["id"])
  })

  it("lets Medusa read fields: replacing, adding, removing, and an area whole", async () => {
    expect((await prepareQuery(list, { fields: "title" })).fields).toEqual([
      "id",
      "title",
    ])
    expect(
      (await prepareQuery(list, { fields: "+*sections,-metadata" })).fields
    ).toEqual([
      "id",
      "mostra_published_at",
      "mostra_status",
      "sections.*",
      "slug",
      "title",
      "updated_at",
    ])
  })

  it("answers the authorship only when fields name it", async () => {
    expect((await prepareQuery(list)).fields).not.toContain("mostra_created_by")
    expect(
      (await prepareQuery(list, { fields: "+mostra_created_by" })).fields
    ).toContain("mostra_created_by")
  })

  it("leaves out without an error a hidden field and an unknown one", async () => {
    expect(
      (await prepareQuery(list, { fields: "title,notes,nope" })).fields
    ).toEqual(["id", "title"])
  })

  it("orders by an allowed field, and refuses any other", async () => {
    expect(
      (await prepareQuery(list, { order: "-title" })).pagination
    ).toMatchObject({ order: { title: "DESC" } })
    await expect(prepareQuery(list, { order: "notes" })).rejects.toMatchObject({
      type: "invalid_data",
    })
  })

  it.each([
    ["a limit over 100", { limit: "101" }],
    ["a key it does not declare", { nope: "1" }],
    ["deleted documents", { with_deleted: "true" }],
  ])("refuses %s on a list", (_label, query) => {
    expect(list.schema.safeParse(query).success).toBe(false)
  })

  it("takes a filterable boolean as a list's query key, from its text", () => {
    const { list } = prepareStoreQuery(
      {
        ...INPUT,
        fields: [
          ...INPUT.fields,
          {
            ...buildField("vegan"),
            kind: "boolean",
            store: { filterable: true },
          },
        ],
      },
      undefined,
      PATH
    )

    expect(list.schema.parse({ vegan: "true" })).toMatchObject({ vegan: true })
    expect(list.schema.parse({ vegan: "false" })).toMatchObject({
      vegan: false,
    })
    expect(list.schema.safeParse({ vegan: "maybe" }).success).toBe(false)
    expect(list.schema.safeParse({ title: "Soup" }).success).toBe(false)
  })

  describe("combining filters", () => {
    const { list } = prepareStoreQuery(
      {
        ...INPUT,
        fields: [
          ...INPUT.fields,
          {
            ...buildField("vegan"),
            kind: "boolean",
            store: { filterable: true },
          },
          {
            ...buildField("cooked_at"),
            kind: "date",
            store: { filterable: true },
          },
        ],
      },
      undefined,
      PATH
    )

    it("takes a date's operators", () => {
      expect(
        list.schema.parse({
          cooked_at: { $gte: "2026-11-01", $lt: "2026-12-01" },
        })
      ).toMatchObject({ cooked_at: { $gte: "2026-11-01", $lt: "2026-12-01" } })
    })

    it("takes $and and $or of the list's filters, each read as at the top level", () => {
      expect(
        list.schema.parse({
          $or: [{ vegan: "true" }, { cooked_at: "2026-11-01" }],
          $and: [{ vegan: "false" }],
        })
      ).toMatchObject({
        $or: [{ vegan: true }, { cooked_at: "2026-11-01" }],
        $and: [{ vegan: false }],
      })
    })

    it("drops $or and $and nested in an item of $and", () => {
      expect(
        list.schema.parse({
          $and: [{ $or: [{ vegan: "true" }], vegan: "false" }],
        })
      ).toMatchObject({ $and: [{ vegan: false }] })
      expect(
        list.schema.parse({ $and: [{ $or: [{ vegan: "true" }] }] })
      ).toMatchObject({ $and: [{}] })
    })

    it("drops an unknown key inside $or, and refuses one at the top level", () => {
      expect(
        list.schema.parse({ $or: [{ foo: "1", vegan: "true" }] })
      ).toMatchObject({ $or: [{ vegan: true }] })
      expect(list.schema.parse({ $or: [{ foo: "1" }] })).toMatchObject({
        $or: [{}],
      })
      expect(list.schema.safeParse({ foo: "1" }).success).toBe(false)
    })
  })

  it.each<[string, Partial<Field>]>([
    ["a relationship on a belongsTo", { kind: "relationship" }],
    [
      "a relationship on a manyToMany",
      { kind: "relationship", multiple: true },
    ],
    ["a select", { kind: "select" }],
    ["a combobox", { kind: "combobox" }],
    ["a combobox of several values", { kind: "combobox", multiple: true }],
    ["a text_list", { kind: "text_list" }],
  ])(
    "takes a filterable %s as one value or a list, and refuses an empty value",
    (_label, field) => {
      const { list } = prepareStoreQuery(
        {
          ...INPUT,
          fields: [
            ...INPUT.fields,
            { ...buildField("tags"), ...field, store: { filterable: true } },
          ],
        },
        undefined,
        PATH
      )

      expect(list.schema.parse({ tags: "tag_1" })).toMatchObject({
        tags: ["tag_1"],
      })
      expect(list.schema.parse({ tags: ["tag_1", "tag_2"] })).toMatchObject({
        tags: ["tag_1", "tag_2"],
      })
      expect(list.schema.safeParse({ tags: "" }).success).toBe(false)
      expect(list.schema.safeParse({ tags: [] }).success).toBe(false)
    }
  )

  it.each([
    [
      "a field of another kind",
      {
        fields: [
          { ...buildField("title"), store: { filterable: true as const } },
        ],
      },
      /field "title" is filterable, but only a boolean, date, relationship, select, combobox or text_list field can be filterable/,
    ],
    [
      "a hidden field",
      {
        fields: [
          {
            ...buildField("vegan"),
            kind: "boolean" as const,
            store: { hidden: true as const, filterable: true as const },
          },
        ],
      },
      /field "vegan" is filterable and hidden/,
    ],
    [
      "a block's field",
      {
        blocks: {
          ...INPUT.blocks,
          tip: {
            slug: "tip",
            fields: [
              { ...buildField("text"), store: { filterable: true as const } },
            ],
            areas: [],
          },
        },
      },
      /block "tip": field "text" is filterable, and a block's field never is/,
    ],
  ])("refuses a filterable %s", (_label, input, message) => {
    expect(() =>
      prepareStoreQuery({ ...INPUT, ...input }, undefined, PATH)
    ).toThrow(message)
  })

  it("takes only fields on a single document", () => {
    expect(retrieve.schema.safeParse({ fields: "title" }).success).toBe(true)
    expect(retrieve.schema.safeParse({ limit: "1" }).success).toBe(false)
  })

  it("takes the config's defaults, page size and relations limit", async () => {
    const configured = prepareStoreQuery(
      INPUT,
      {
        list: { defaults: ["title"], defaultLimit: 12, storeRelationsLimit: 2 },
        retrieve: { defaults: ["title", "sections"], storeRelationsLimit: 3 },
      },
      PATH
    )

    expect(await prepareQuery(configured.list)).toEqual({
      fields: ["title"],
      pagination: { skip: 0, take: 12, order: undefined },
    })
    expect((await prepareQuery(configured.retrieve)).fields).toEqual([
      "sections",
      "title",
    ])
    expect(configured.list.config.storeRelationsLimit).toBe(2)
    expect(configured.retrieve.config.storeRelationsLimit).toBe(3)
  })

  it.each([
    ["a hidden field", { list: { defaults: ["notes"] } }],
    ["an unknown field", { retrieve: { defaults: ["nope"] } }],
    ["an area on a list", { list: { defaults: ["title", "sections"] } }],
    [
      "a block field on a list",
      { list: { defaults: ["sections.step.heading"] } },
    ],
    ["a page size over 100", { list: { defaultLimit: 101 } }],
    ["a page size of 0", { list: { defaultLimit: 0 } }],
  ])("refuses a store config naming %s", (_label, store) => {
    expect(() => prepareStoreQuery(INPUT, store, PATH)).toThrow(
      /: collection "recipe": store\./
    )
  })

  it("builds every registered collection's query from its config", () => {
    const registry = prepareRegistry(
      buildConfigWithStore({ list: { defaultLimit: 5 } })
    )

    expect(registry.collections.recipe.storeQuery.list.config).toMatchObject({
      defaultLimit: 5,
      allowed: expect.arrayContaining([
        "title",
        "cover",
        "sections",
        "sections.step.heading",
        "sections.callout.image",
        "sections.step.tips.tip.text",
      ]),
    })
  })

  describe("a relation's object", () => {
    const { collections } = prepareRegistry(buildTestConfig())
    const tags = collections.tag.storeQuery.list.schema
    const recipes = collections.recipe.storeQuery.list.schema

    it("takes the target's filterable fields, read as at the top level", () => {
      expect(
        tags.parse({ recipes: { vegan: "true", status: "tested" } })
      ).toMatchObject({ recipes: { vegan: true, status: ["tested"] } })
    })

    it("takes id with $exists true only", () => {
      expect(
        recipes.parse({ tags: { id: { $exists: "true" } } })
      ).toMatchObject({ tags: { id: { $exists: true } } })
      expect(
        recipes.safeParse({ tags: { id: { $exists: "false" } } }).success
      ).toBe(false)
    })

    it("drops an unknown key and the target's key of a manyToMany", () => {
      expect(
        tags.parse({ recipes: { foo: "1", tag_ids: "ttag_1", vegan: "true" } })
      ).toEqual({ limit: 20, offset: 0, recipes: { vegan: true } })
    })

    it("takes $and and $or inside it, and sits inside the list's $or", () => {
      expect(
        tags.parse({
          recipes: { $or: [{ vegan: "true" }, { status: "tested" }] },
          $or: [{ recipes: { id: { $exists: "true" } } }],
        })
      ).toMatchObject({
        recipes: { $or: [{ vegan: true }, { status: ["tested"] }] },
        $or: [{ recipes: { id: { $exists: true } } }],
      })
    })

    it("is refused for a relation to a collection kept out of the store", () => {
      const config = buildTestConfig()
      const keptOut = prepareRegistry({
        ...config,
        collections: config.collections.map((collection) =>
          collection.slug === "tag"
            ? { ...collection, store: false }
            : collection
        ),
      })

      expect(
        keptOut.collections.recipe.storeQuery.list.schema.safeParse({
          tags: { id: { $exists: "true" } },
        }).success
      ).toBe(false)
    })
  })

  it("still builds the query of a collection kept out of the store", () => {
    const registry = prepareRegistry(buildConfigWithStore(false))

    expect(registry.collections.recipe.store).toBe(false)
    expect(registry.collections.recipe.storeQuery.list.config.isList).toBe(true)
  })
})
