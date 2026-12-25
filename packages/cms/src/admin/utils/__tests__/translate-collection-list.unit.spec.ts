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
import { ColumnPosition } from "../../../shared/layout/constants/column-position"
import { ActionType } from "../../../lib/config/admin-shared/constants/action-type"
import { EditMode } from "../../../lib/config/admin-shared/constants/edit-mode"
import { FieldType } from "../../../lib/config/admin-shared/constants/field-type"
import { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"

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
  kind: FieldType.TEXT,
  label: buildTranslation("fields.title"),
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

/**
 * Builds a block type holding a translated label, field, area and section.
 *
 * @returns The block type.
 */
const buildBlock = (): ClientBlock<ClientText> => ({
  slug: "card_grid",
  idPrefix: "tcgrid",
  labels: {
    singular: buildTranslation("cardGrid.singular"),
    plural: "Card grids",
  },
  fields: [
    buildField({ name: "title", label: buildTranslation("cardGrid.title") }),
  ],
  areas: [
    {
      name: "items",
      label: buildTranslation("cardGrid.items"),
      blocks: ["card"],
    },
  ],
  admin: {
    sections: [{ label: buildTranslation("cardGrid.main"), fields: ["title"] }],
  },
})

/**
 * Builds a collection holding translations at every depth, beside plain texts.
 *
 * @returns The collection.
 */
const buildCollection = (): CollectionWithCount<ClientText> => ({
  slug: "post",
  idPrefix: "tpost",
  labels: { singular: buildTranslation("post.singular"), plural: "Posts" },
  drafts: true,
  singleton: false,
  inStore: true,
  count: 2,
  admin: {
    table: {
      columns: [{ field: "title", label: buildTranslation("post.title") }],
    },
    edit: EditMode.PAGE,
    description: buildTranslation("post.description"),
    route: "post",
    actions: [
      { type: ActionType.COLLECTION, collection: "post_tag" },
      {
        type: ActionType.LINK,
        label: buildTranslation("post.import"),
        to: "/import",
      },
      { type: ActionType.CREATE },
    ],
    sections: [
      {
        key: "main",
        label: "Main",
        position: ColumnPosition.MAIN,
        edit: EditMode.PAGE,
        sharesPage: false,
        fields: [
          { type: LayoutNodeType.ROW, fields: ["title", "layout"] },
          {
            type: LayoutNodeType.TABS,
            tabs: [
              {
                label: buildTranslation("post.tab"),
                fields: [
                  {
                    type: LayoutNodeType.COLLAPSIBLE,
                    label: buildTranslation("post.more", {
                      context: "short",
                    }),
                    fields: ["title"],
                  },
                ],
              },
              { label: "Other", fields: ["layout"] },
            ],
          },
        ],
      },
    ],
  },
  columns: ["title"],
  uniqueColumns: [],
  fields: [
    buildField({ description: buildTranslation("fields.titleHint") }),
    buildField({
      name: "layout",
      kind: FieldType.SELECT,
      label: "Layout",
      options: [
        { value: "standard", label: buildTranslation("layout.standard") },
      ],
    }),
  ],
  areas: [
    {
      name: "sections",
      label: buildTranslation("post.sections"),
      blocks: ["card_grid"],
    },
  ],
  validationScopes: [{ names: ["title", "layout", "sections"] }],
  blocks: [buildBlock()],
  maxDepth: 4,
})

/**
 * Translates a list of one collection.
 *
 * @returns The collection as the walk returns it.
 */
const translatePost = () =>
  translateCollectionList(
    {
      collections: [buildCollection()],
      routes: [],
      media_provider: null,
      localization: { defaultLocale: null, locales: [] },
    },
    fakeT
  ).collections[0]

/**
 * Reads the collection's first section, a `details` one.
 *
 * @param post - The translated collection.
 * @returns The section.
 */
const getMainSection = (post: ReturnType<typeof translatePost>) =>
  post.admin.sections[0] as RegistryLayoutSection<string>

describe("translateCollectionList", () => {
  it("turns every translation into its text, at any depth, with its namespace and options", () => {
    const post = translatePost()

    expect(post.labels.singular).toBe("cms-test:post.singular")
    expect(post.admin.description).toBe("cms-test:post.description")
    expect(post.admin.table?.columns[0]).toEqual({
      field: "title",
      label: "cms-test:post.title",
    })
    expect(post.admin.actions[1]).toEqual({
      type: "link",
      label: "cms-test:post.import",
      to: "/import",
    })
    expect(post.fields[0]).toMatchObject({
      label: "cms-test:fields.title",
      description: "cms-test:fields.titleHint",
    })
    expect(post.fields[1].options).toEqual([
      { value: "standard", label: "cms-test:layout.standard" },
    ])
    expect(post.areas[0].label).toBe("cms-test:post.sections")
    expect(getMainSection(post).fields[1]).toEqual({
      type: LayoutNodeType.TABS,
      tabs: [
        {
          label: "cms-test:post.tab",
          fields: [
            {
              type: LayoutNodeType.COLLAPSIBLE,
              label: 'cms-test:post.more{"context":"short"}',
              fields: ["title"],
            },
          ],
        },
        { label: "Other", fields: ["layout"] },
      ],
    })
    expect(post.blocks[0]).toMatchObject({
      labels: { singular: "cms-test:cardGrid.singular", plural: "Card grids" },
      fields: [{ label: "cms-test:cardGrid.title" }],
      areas: [{ name: "items", label: "cms-test:cardGrid.items" }],
      admin: { sections: [{ label: "cms-test:cardGrid.main" }] },
    })
  })

  it("keeps a string as written and a node's or an action's own type as it is", () => {
    const post = translatePost()

    expect(post.labels.plural).toBe("Posts")
    expect(post.fields[1].label).toBe("Layout")
    expect(post.admin.sections[0].label).toBe("Main")
    expect(getMainSection(post).fields[0]).toEqual({
      type: LayoutNodeType.ROW,
      fields: ["title", "layout"],
    })
    expect(post.admin.actions[0]).toEqual({
      type: ActionType.COLLECTION,
      collection: "post_tag",
    })
    expect(post.admin.actions[2]).toEqual({ type: ActionType.CREATE })
  })

  it("keeps the response's other keys, and translates a route's label", () => {
    const list = translateCollectionList(
      {
        collections: [buildCollection()],
        routes: [
          {
            slug: "post",
            label: buildTranslation("post.route"),
            collections: [{ collection: "post", key: "post" }],
            children: ["post_tag"],
          },
          {
            slug: "post_tag",
            label: "Tags",
            collections: [{ collection: "post_tag", key: "post_tag" }],
            parent: "post",
            children: [],
          },
        ],
        media_provider: { searchable: true, maxFileSize: 10 },
        localization: { defaultLocale: null, locales: [] },
      },
      fakeT
    )

    expect(list.media_provider).toEqual({ searchable: true, maxFileSize: 10 })
    expect(list.routes.map(({ slug, label }) => [slug, label])).toEqual([
      ["post", "cms-test:post.route"],
      ["post_tag", "Tags"],
    ])
    expect(list.collections[0]).toMatchObject({
      slug: "post",
      count: 2,
      maxDepth: 4,
      columns: ["title"],
    })
  })
})
