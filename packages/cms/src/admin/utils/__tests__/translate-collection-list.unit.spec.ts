import type { ClientBlock } from "../../../lib/block/admin-shared/types/block"
import type { Field } from "../../../lib/field/admin-shared/types/field"
import {
  translateCollectionList,
  type TranslateText,
} from "../translate-collection-list"
import type {
  ClientText,
  TranslatedText,
} from "../../../lib/config/admin-shared/types/text"
import type { RegistryLayoutSection } from "../../../lib/layout/admin-shared/types/layout-section"
import type { CollectionWithCount } from "../../../workflows/cms/types/collection"

/**
 * Stands in for i18next's `t`, showing the namespace, the key and the options it was given.
 *
 * @param key - The key.
 * @param options - The options, with the namespace.
 * @returns The namespace, the key and the options.
 */
const fakeT: TranslateText = (key, { ns, ...options }) =>
  Object.keys(options).length
    ? `${ns}:${key}${JSON.stringify(options)}`
    : `${ns}:${key}`

/**
 * Builds a translation of the test namespace, as the server answers it.
 *
 * @param key - The key.
 * @param options - i18next's options, if any.
 * @returns The translation.
 */
const buildTranslation = (
  key: string,
  options?: TranslatedText["options"]
): TranslatedText => ({
  type: "translation",
  key,
  ns: "cms-test",
  ...(options && { options }),
})

/**
 * Builds a field as far as the walk reads it.
 *
 * @param overrides - Keys to replace.
 * @returns The field.
 */
const buildField = (
  overrides: Partial<Field<ClientText>> = {}
): Field<ClientText> => ({
  name: "title",
  kind: "text",
  label: buildTranslation("fields.title"),
  searchable: false,
  nullable: true,
  ...overrides,
})

/**
 * Builds a block type holding a translated label, field, area and section.
 *
 * @returns The block type.
 */
const buildBlock = (): ClientBlock<ClientText> => ({
  slug: "step",
  idPrefix: "tstep",
  labels: { singular: buildTranslation("step.singular"), plural: "Steps" },
  fields: [
    buildField({ name: "heading", label: buildTranslation("step.heading") }),
  ],
  areas: [
    { name: "tips", label: buildTranslation("step.tips"), blocks: ["tip"] },
  ],
  admin: {
    sections: [{ label: buildTranslation("step.main"), fields: ["heading"] }],
  },
})

/**
 * Builds a collection holding translations at every depth, beside plain texts.
 *
 * @returns The collection.
 */
const buildCollection = (): CollectionWithCount<ClientText> => ({
  slug: "recipe",
  idPrefix: "trec",
  labels: { singular: buildTranslation("recipe.singular"), plural: "Recipes" },
  drafts: true,
  singleton: false,
  store: true,
  count: 2,
  admin: {
    table: {
      columns: [{ field: "title", label: buildTranslation("recipe.title") }],
    },
    edit: "page",
    description: buildTranslation("recipe.description"),
    route: "recipe",
    actions: [
      { type: "collection", collection: "tag" },
      { type: "link", label: buildTranslation("recipe.import"), to: "/import" },
      { type: "create" },
    ],
    sections: [
      {
        key: "main",
        label: "Main",
        position: "main",
        edit: "page",
        sharesPage: false,
        fields: [
          { type: "row", fields: ["title", "difficulty"] },
          {
            type: "tabs",
            tabs: [
              {
                label: buildTranslation("recipe.tab"),
                fields: [
                  {
                    type: "collapsible",
                    label: buildTranslation("recipe.more", {
                      context: "short",
                    }),
                    fields: ["title"],
                  },
                ],
              },
              { label: "Other", fields: ["difficulty"] },
            ],
          },
        ],
      },
    ],
  },
  columns: ["title"],
  unique: [],
  fields: [
    buildField({ description: buildTranslation("fields.titleHint") }),
    buildField({
      name: "difficulty",
      kind: "select",
      label: "Difficulty",
      options: [{ value: "easy", label: buildTranslation("difficulty.easy") }],
    }),
  ],
  areas: [
    {
      name: "sections",
      label: buildTranslation("recipe.sections"),
      blocks: ["step"],
    },
  ],
  validationScopes: [{ names: ["title", "difficulty", "sections"] }],
  blocks: [buildBlock()],
  maxDepth: 4,
})

/**
 * Translates a list of one collection.
 *
 * @returns The collection as the walk returns it.
 */
const translateRecipe = () =>
  translateCollectionList(
    { collections: [buildCollection()], routes: [], media_provider: null },
    fakeT
  ).collections[0]

/**
 * Reads the collection's first section, a `details` one.
 *
 * @param recipe - The translated collection.
 * @returns The section.
 */
const getMainSection = (recipe: ReturnType<typeof translateRecipe>) =>
  recipe.admin.sections[0] as RegistryLayoutSection<string>

describe("translateCollectionList", () => {
  it("turns every translation into its text, at any depth, with its namespace and options", () => {
    const recipe = translateRecipe()

    expect(recipe.labels.singular).toBe("cms-test:recipe.singular")
    expect(recipe.admin.description).toBe("cms-test:recipe.description")
    expect(recipe.admin.table?.columns[0]).toEqual({
      field: "title",
      label: "cms-test:recipe.title",
    })
    expect(recipe.admin.actions[1]).toEqual({
      type: "link",
      label: "cms-test:recipe.import",
      to: "/import",
    })
    expect(recipe.fields[0]).toMatchObject({
      label: "cms-test:fields.title",
      description: "cms-test:fields.titleHint",
    })
    expect(recipe.fields[1].options).toEqual([
      { value: "easy", label: "cms-test:difficulty.easy" },
    ])
    expect(recipe.areas[0].label).toBe("cms-test:recipe.sections")
    expect(getMainSection(recipe).fields[1]).toEqual({
      type: "tabs",
      tabs: [
        {
          label: "cms-test:recipe.tab",
          fields: [
            {
              type: "collapsible",
              label: 'cms-test:recipe.more{"context":"short"}',
              fields: ["title"],
            },
          ],
        },
        { label: "Other", fields: ["difficulty"] },
      ],
    })
    expect(recipe.blocks[0]).toMatchObject({
      labels: { singular: "cms-test:step.singular", plural: "Steps" },
      fields: [{ label: "cms-test:step.heading" }],
      areas: [{ name: "tips", label: "cms-test:step.tips" }],
      admin: { sections: [{ label: "cms-test:step.main" }] },
    })
  })

  it("keeps a string as written and a node's or an action's own type as it is", () => {
    const recipe = translateRecipe()

    expect(recipe.labels.plural).toBe("Recipes")
    expect(recipe.fields[1].label).toBe("Difficulty")
    expect(recipe.admin.sections[0].label).toBe("Main")
    expect(getMainSection(recipe).fields[0]).toEqual({
      type: "row",
      fields: ["title", "difficulty"],
    })
    expect(recipe.admin.actions[0]).toEqual({
      type: "collection",
      collection: "tag",
    })
    expect(recipe.admin.actions[2]).toEqual({ type: "create" })
  })

  it("keeps the response's other keys, and translates a route's label", () => {
    const list = translateCollectionList(
      {
        collections: [buildCollection()],
        routes: [
          {
            slug: "recipes",
            label: buildTranslation("recipe.route"),
            collections: [{ collection: "recipe", key: "recipe" }],
            children: ["tags"],
          },
          {
            slug: "tags",
            label: "Tags",
            collections: [{ collection: "tag", key: "tag" }],
            parent: "recipes",
            children: [],
          },
        ],
        media_provider: { searchable: true, maxFileSize: 10 },
      },
      fakeT
    )

    expect(list.media_provider).toEqual({ searchable: true, maxFileSize: 10 })
    expect(list.routes.map(({ slug, label }) => [slug, label])).toEqual([
      ["recipes", "cms-test:recipe.route"],
      ["tags", "Tags"],
    ])
    expect(list.collections[0]).toMatchObject({
      slug: "recipe",
      count: 2,
      maxDepth: 4,
      columns: ["title"],
    })
  })
})
