import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../__tests__/fixtures"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import type { Config } from "../../../config/types/config"
import type { LayoutItemConfig } from "../../../config/admin-shared/types/layout"
import { prepareRegistry } from "../prepare-registry"
import { buildChangedConfig } from "../../../__tests__/utils/build-changed-config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"
import { EditMode } from "../../../config/admin-shared/constants/edit-mode"
import { FieldType } from "../../../config/admin-shared/constants/field-type"
import { LayoutNodeType } from "../../../../shared/layout/constants/layout-node-type"
import { ValidationScopeMode } from "../../../config/admin-shared/constants/validation-scope-mode"

/**
 * Builds the test config with the post's title, notes, reading time and featured flag laid out in its first section.
 * Its other fields and its area are in a second one.
 *
 * @param fields - The layout of the first section.
 * @param change - Changes the post's config further, in place.
 * @returns The config.
 */
const buildConfigWithLayout = (
  fields: LayoutItemConfig[],
  change: (post: CollectionConfig) => void = () => undefined
): Config =>
  buildChangedConfig("post", (post) => {
    post.admin.sections = [
      { key: "product", label: "Product", fields },
      {
        key: "rest",
        label: "Rest",
        fields: Object.keys(post.fields!).filter(
          (name) =>
            !["title", "notes", "reading_time", "featured"].includes(name)
        ),
        areas: ["sections"],
      },
    ]
    change(post)
  })

/**
 * Lists the names of a collection's validation scopes.
 *
 * @param config - The config.
 * @param slug - The collection's slug, or the post's when left out.
 * @returns Per scope, its names.
 */
const listScopeNames = (config: Config, slug = "post") =>
  prepareRegistry(config).collections[slug].validationScopes.map(
    ({ names }) => names
  )

/**
 * Builds a layout node with a `validationScope`, of any value and on any node, as a JS config can.
 *
 * @param node - The node.
 * @param validationScope - The key's value.
 * @returns The node with the key.
 */
const buildScopedNode = (node: object, validationScope: unknown = true) =>
  ({ ...node, validationScope }) as unknown as LayoutItemConfig

describe("prepareRegistry, on validation scopes", () => {
  it("makes each section a scope, its areas included, and the slug one of its own", () => {
    expect(listScopeNames(buildTestConfig())).toEqual([
      [
        "title",
        "reading_time",
        "featured",
        "published_on",
        "layout",
        "status",
        "keywords",
        "notes",
        "body",
        "related_post_id",
        "tag_ids",
      ],
      ["cover", "gallery"],
      ["sections"],
      ["author_id", "excerpt", "product_ids"],
      ["slug"],
    ])
  })

  it("makes the whole document one scope with document", () => {
    const { post } = prepareRegistry(
      buildChangedConfig("post", (collection) => {
        collection.validationScope = ValidationScopeMode.DOCUMENT
      })
    ).collections

    expect(post.validationScopeMode).toBe("document")
    expect(post.validationScopes).toHaveLength(1)
    expect([...post.validationScopes[0].names].sort()).toEqual(
      [...post.fields.map(({ name }) => name), "sections"].sort()
    )
  })

  it("takes a tab with the key, and a collapsible with the key inside it, out of the section's scope", () => {
    const [section, tab, collapsible] = listScopeNames(
      buildConfigWithLayout([
        {
          type: LayoutNodeType.TABS,
          tabs: [
            { label: "Basics", fields: ["title"] },
            {
              label: "Delivery",
              validationScope: true,
              fields: [
                "reading_time",
                {
                  type: LayoutNodeType.COLLAPSIBLE,
                  label: "More",
                  validationScope: true,
                  fields: ["notes"],
                },
                "featured",
              ],
            },
          ],
        },
      ])
    )

    expect(section).toEqual(["title"])
    expect(tab).toEqual(["reading_time", "featured"])
    expect(collapsible).toEqual(["notes"])
  })

  it("lets a save leave a part with the key empty, unless the model requires one of its columns", () => {
    const { post } = prepareRegistry(
      buildConfigWithLayout([
        "title",
        {
          type: LayoutNodeType.GROUP,
          label: "Numbers",
          validationScope: true,
          fields: ["reading_time", "featured"],
        },
        {
          type: LayoutNodeType.GROUP,
          label: "Notes",
          validationScope: true,
          fields: ["notes"],
        },
      ])
    ).collections

    expect(post.validationScopes.slice(0, 3)).toEqual([
      { names: ["title"] },
      { names: ["reading_time", "featured"], optional: true },
      { names: ["notes"] },
    ])
  })

  it("takes a group with the key out, its row and its component node included", () => {
    const [section, group] = listScopeNames(
      buildConfigWithLayout([
        "title",
        {
          type: LayoutNodeType.GROUP,
          label: "Details",
          validationScope: true,
          fields: [
            { type: LayoutNodeType.ROW, fields: ["reading_time", "featured"] },
            {
              type: LayoutNodeType.COMPONENT,
              component: "note",
              fields: { text: "notes" },
            },
          ],
        },
      ])
    )

    expect(section).toEqual(["title"])
    expect(group).toEqual(["reading_time", "featured", "notes"])
  })

  it("keeps the fields of nodes without the key in the section's scope, and leaves out an empty scope", () => {
    expect(
      listScopeNames(
        buildConfigWithLayout([
          { type: LayoutNodeType.ROW, fields: ["title", "reading_time"] },
          {
            type: LayoutNodeType.COMPONENT,
            component: "pair",
            fields: ["notes", "featured"],
          },
        ])
      )[0]
    ).toEqual(["title", "reading_time", "notes", "featured"])
    expect(
      listScopeNames(
        buildConfigWithLayout([
          {
            type: LayoutNodeType.GROUP,
            label: "All",
            validationScope: true,
            fields: ["title", "notes", "reading_time", "featured"],
          },
        ])
      )
    ).toEqual([
      ["title", "notes", "reading_time", "featured"],
      expect.arrayContaining(["status", "sections"]),
      ["slug"],
    ])
  })

  it("takes a slug out of a part with the key, which may be left empty without it", () => {
    const config = buildConfigWithLayout([
      "title",
      "notes",
      {
        type: LayoutNodeType.GROUP,
        label: "Listing",
        validationScope: true,
        fields: ["slug", "reading_time", "featured"],
      },
    ])
    const post = config.collections[0]
    post.admin.sections[1].fields = post.admin.sections[1].fields.filter(
      (name) => name !== "slug"
    )
    const { validationScopes } = prepareRegistry(config).collections.post

    expect(validationScopes[1]).toEqual({
      names: ["reading_time", "featured"],
      optional: true,
    })
    expect(validationScopes.at(-1)).toEqual({ names: ["slug"] })
  })

  it("lists the fields whose column the model requires, without the plugin's own columns", () => {
    const {
      post,
      footer,
      site_settings: siteSettings,
    } = prepareRegistry(buildTestConfig()).collections

    expect(post.requiredColumns).toEqual(["notes"])
    expect(footer.requiredColumns).toEqual(["title"])
    expect(siteSettings.requiredColumns).toEqual([])
  })

  const rest = ["title", "notes", "reading_time", "featured"]
  const group = { type: LayoutNodeType.GROUP, label: "Details", fields: rest }

  it.each<[string, Config, string]>([
    [
      "an unknown value on the collection",
      buildChangedConfig("post", (post) => {
        post.validationScope = "tab" as never
      }),
      'collection "post": "validationScope" needs "section" or "document"',
    ],
    [
      "a value other than true on a part",
      buildConfigWithLayout([buildScopedNode(group, "details")]),
      'collection "post": a group "Details" takes "validationScope" true only',
    ],
    [
      "false on a tab",
      buildConfigWithLayout([
        {
          type: LayoutNodeType.TABS,
          tabs: [
            { label: "Basics", fields: ["title", "notes"] },
            buildScopedNode(
              { label: "Delivery", fields: ["reading_time", "featured"] },
              false
            ) as never,
          ],
        },
      ]),
      'collection "post": a tab "Delivery" takes "validationScope" true only',
    ],
    [
      "the key on a part of a collection with document",
      buildConfigWithLayout([buildScopedNode(group)], (post) => {
        post.validationScope = ValidationScopeMode.DOCUMENT
      }),
      'collection "post": a group "Details" takes no "validationScope", as the collection checks the whole document',
    ],
    [
      "the key on a section",
      buildConfigWithLayout(rest, (post) => {
        Object.assign(post.admin.sections[0], { validationScope: true })
      }),
      'collection "post": a section takes no "validationScope"',
    ],
    [
      "the key on a row",
      buildConfigWithLayout([
        buildScopedNode({ type: LayoutNodeType.ROW, fields: rest }),
      ]),
      'collection "post": a row takes no "validationScope"',
    ],
    [
      "the key on a component node",
      buildConfigWithLayout([
        buildScopedNode({
          type: LayoutNodeType.COMPONENT,
          component: "all",
          fields: rest,
        }),
      ]),
      'collection "post": a component takes no "validationScope"',
    ],
    [
      "the key on tabs in place of a tab",
      buildConfigWithLayout([
        buildScopedNode({
          type: LayoutNodeType.TABS,
          tabs: [
            { label: "One", fields: ["title", "notes"] },
            { label: "Two", fields: ["reading_time", "featured"] },
          ],
        }),
      ]),
      'collection "post": tabs take no "validationScope"',
    ],
  ])("refuses %s", (_name, config, message) => {
    expect(findRegistryError(config)).toContain(message)
  })

  it("refuses the key on a layout node of a block", () => {
    const config = buildTestConfig()
    config.blocks![0].admin = {
      sections: [
        {
          label: "Main",
          fields: [
            buildScopedNode({
              type: LayoutNodeType.GROUP,
              label: "Texts",
              fields: ["title"],
            }),
          ],
        },
      ],
    }

    expect(findRegistryError(config)).toContain(
      'block "card_grid": a group "Texts" takes no "validationScope", as a block is checked whole'
    )
  })
})

describe("prepareRegistry, on a singleton's rules over several scopes", () => {
  /**
   * Builds the test config with a rule of the site settings, whose title is one scope and whose announcement
   * and featured post are another.
   *
   * @param shape - The fields the rule reads.
   * @param change - Changes the site settings' config further, in place.
   * @returns The config.
   */
  const buildConfigWithRule = (
    shape: z.ZodRawShape,
    change: (siteSettings: CollectionConfig) => void = () => undefined
  ) =>
    buildChangedConfig("site_settings", (siteSettings) => {
      siteSettings.serverValidation = z.object(shape).refine(() => true)
      change(siteSettings)
    })

  const message =
    'collection "site_settings": "serverValidation" reads "announcement", which is empty until its validation scope is saved, so the rule must take null for it'

  it("takes a rule inside one scope, whether or not it takes null", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          announcement: z.string(),
          featured_post_id: z.string(),
        })
      )
    ).toBe("")
  })

  it("refuses a rule over two scopes at the field it takes no null for", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          title: z.string().nullable(),
          announcement: z.string(),
        })
      )
    ).toContain(message)
  })

  it("refuses the field by what Zod does with null, though its schema has a name", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          title: z.string().nullable(),
          announcement: z.string().meta({ id: "Announcement" }),
        })
      )
    ).toContain(message)
  })

  it("takes a rule that turns null into a text", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          title: z.coerce.string(),
          announcement: z.string().catch(""),
        })
      )
    ).toBe("")
  })

  it("checks the rule of a publish as well", () => {
    const config = buildChangedConfig("site_settings", (siteSettings) => {
      siteSettings.serverPublishValidation = z.object({
        title: z.string(),
        announcement: z.string().nullable(),
      })
    })

    expect(findRegistryError(config)).toContain(
      'collection "site_settings": "serverPublishValidation" reads "title"'
    )
  })

  it("takes the same rule when every field accepts null, when the document is one scope, and in a list", () => {
    const shape = { title: z.string().nullable(), announcement: z.string() }

    expect(
      findRegistryError(
        buildConfigWithRule({ ...shape, announcement: z.string().nullable() })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildConfigWithRule(shape, (siteSettings) => {
          siteSettings.validationScope = ValidationScopeMode.DOCUMENT
        })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildConfigWithRule(shape, (siteSettings) => {
          delete siteSettings.singleton
        })
      )
    ).toBe("")
  })
})

describe("prepareRegistry, on a singleton checked whole", () => {
  const message =
    'collection "site_settings": "validationScope" "document" needs the required fields in one place, as their forms would block each other'

  /**
   * Builds the test config with the site settings checked whole at every save, their title required beside
   * their announcement.
   *
   * @param change - Changes the site settings' config further, in place.
   * @returns The config.
   */
  const buildWholeSiteSettingsConfig = (
    change: (siteSettings: CollectionConfig) => void = () => undefined
  ) =>
    buildChangedConfig("site_settings", (siteSettings) => {
      siteSettings.validationScope = ValidationScopeMode.DOCUMENT
      siteSettings.fields!.title = {
        type: FieldType.TEXT,
        label: "Title",
        serverValidation: z.string(),
      }
      change(siteSettings)
    })

  it("refuses required fields in two drawers", () => {
    expect(findRegistryError(buildWholeSiteSettingsConfig())).toContain(message)
  })

  it("takes them in one drawer, and on the singleton's page", () => {
    expect(
      findRegistryError(
        buildWholeSiteSettingsConfig((siteSettings) => {
          siteSettings.admin.sections = [
            {
              key: "texts",
              label: "Texts",
              fields: ["title", "announcement"],
            },
            { key: "post", label: "Post", fields: ["featured_post_id"] },
          ]
        })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildWholeSiteSettingsConfig((siteSettings) => {
          siteSettings.admin.edit = EditMode.PAGE
        })
      )
    ).toBe("")
  })

  it("takes them in two sections of a list, whose document is edited whole", () => {
    expect(
      findRegistryError(
        buildWholeSiteSettingsConfig((siteSettings) => {
          delete siteSettings.singleton
        })
      )
    ).toBe("")
  })
})
