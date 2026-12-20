import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../__tests__/fixtures"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import type { Config } from "../../../config/types/config"
import type { LayoutItemConfig } from "../../../config/admin-shared/types/layout"
import { prepareRegistry } from "../prepare-registry"
import { buildChangedConfig } from "../../../__tests__/utils/build-changed-config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"

/**
 * Builds the test config with the recipe's title, notes, servings and vegan laid out in its first section.
 * Its other fields and its area are in a second one.
 *
 * @param fields - The layout of the first section.
 * @param change - Changes the recipe's config further, in place.
 * @returns The config.
 */
const buildConfigWithLayout = (
  fields: LayoutItemConfig[],
  change: (recipe: CollectionConfig) => void = () => undefined
): Config =>
  buildChangedConfig("recipe", (recipe) => {
    recipe.admin.sections = [
      { key: "product", label: "Product", fields },
      {
        key: "rest",
        label: "Rest",
        fields: Object.keys(recipe.fields!).filter(
          (name) => !["title", "notes", "servings", "vegan"].includes(name)
        ),
        areas: ["sections"],
      },
    ]
    change(recipe)
  })

/**
 * Lists the names of a collection's validation scopes.
 *
 * @param config - The config.
 * @param slug - The collection's slug, or the recipe's when left out.
 * @returns Per scope, its names.
 */
const listScopeNames = (config: Config, slug = "recipe") =>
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
        "servings",
        "vegan",
        "cooked_at",
        "difficulty",
        "status",
        "labels",
        "notes",
        "summary",
        "related_recipe_id",
        "tag_ids",
      ],
      ["cover", "gallery"],
      ["sections"],
      ["slug"],
    ])
  })

  it("makes the whole document one scope with document", () => {
    const { recipe } = prepareRegistry(
      buildChangedConfig("recipe", (collection) => {
        collection.validationScope = "document"
      })
    ).collections

    expect(recipe.validationScopeMode).toBe("document")
    expect(recipe.validationScopes).toHaveLength(1)
    expect([...recipe.validationScopes[0].names].sort()).toEqual(
      [...recipe.fields.map(({ name }) => name), "sections"].sort()
    )
  })

  it("takes a tab with the key, and a collapsible with the key inside it, out of the section's scope", () => {
    const [section, tab, collapsible] = listScopeNames(
      buildConfigWithLayout([
        {
          type: "tabs",
          tabs: [
            { label: "Basics", fields: ["title"] },
            {
              label: "Delivery",
              validationScope: true,
              fields: [
                "servings",
                {
                  type: "collapsible",
                  label: "More",
                  validationScope: true,
                  fields: ["notes"],
                },
                "vegan",
              ],
            },
          ],
        },
      ])
    )

    expect(section).toEqual(["title"])
    expect(tab).toEqual(["servings", "vegan"])
    expect(collapsible).toEqual(["notes"])
  })

  it("lets a save leave a part with the key empty, unless the model requires one of its columns", () => {
    const { recipe } = prepareRegistry(
      buildConfigWithLayout([
        "title",
        {
          type: "group",
          label: "Numbers",
          validationScope: true,
          fields: ["servings", "vegan"],
        },
        {
          type: "group",
          label: "Notes",
          validationScope: true,
          fields: ["notes"],
        },
      ])
    ).collections

    expect(recipe.validationScopes.slice(0, 3)).toEqual([
      { names: ["title"] },
      { names: ["servings", "vegan"], optional: true },
      { names: ["notes"] },
    ])
  })

  it("takes a group with the key out, its row and its component node included", () => {
    const [section, group] = listScopeNames(
      buildConfigWithLayout([
        "title",
        {
          type: "group",
          label: "Details",
          validationScope: true,
          fields: [
            { type: "row", fields: ["servings", "vegan"] },
            { type: "component", component: "note", fields: { text: "notes" } },
          ],
        },
      ])
    )

    expect(section).toEqual(["title"])
    expect(group).toEqual(["servings", "vegan", "notes"])
  })

  it("keeps the fields of nodes without the key in the section's scope, and leaves out an empty scope", () => {
    expect(
      listScopeNames(
        buildConfigWithLayout([
          { type: "row", fields: ["title", "servings"] },
          { type: "component", component: "pair", fields: ["notes", "vegan"] },
        ])
      )[0]
    ).toEqual(["title", "servings", "notes", "vegan"])
    expect(
      listScopeNames(
        buildConfigWithLayout([
          {
            type: "group",
            label: "All",
            validationScope: true,
            fields: ["title", "notes", "servings", "vegan"],
          },
        ])
      )
    ).toEqual([
      ["title", "notes", "servings", "vegan"],
      expect.arrayContaining(["status", "sections"]),
      ["slug"],
    ])
  })

  it("takes a slug out of a part with the key, which may be left empty without it", () => {
    const config = buildConfigWithLayout([
      "title",
      "notes",
      {
        type: "group",
        label: "Listing",
        validationScope: true,
        fields: ["slug", "servings", "vegan"],
      },
    ])
    const recipe = config.collections[0]
    recipe.admin.sections[1].fields = recipe.admin.sections[1].fields.filter(
      (name) => name !== "slug"
    )
    const { validationScopes } = prepareRegistry(config).collections.recipe

    expect(validationScopes[1]).toEqual({
      names: ["servings", "vegan"],
      optional: true,
    })
    expect(validationScopes.at(-1)).toEqual({ names: ["slug"] })
  })

  it("lists the fields whose column the model requires, without the plugin's own columns", () => {
    const { recipe, faq, settings } =
      prepareRegistry(buildTestConfig()).collections

    expect(recipe.requiredColumns).toEqual(["notes"])
    expect(faq.requiredColumns).toEqual(["title"])
    expect(settings.requiredColumns).toEqual([])
  })

  const rest = ["title", "notes", "servings", "vegan"]
  const group = { type: "group", label: "Details", fields: rest }

  it.each<[string, Config, string]>([
    [
      "an unknown value on the collection",
      buildChangedConfig("recipe", (recipe) => {
        recipe.validationScope = "tab" as never
      }),
      'collection "recipe": "validationScope" needs "section" or "document"',
    ],
    [
      "a value other than true on a part",
      buildConfigWithLayout([buildScopedNode(group, "details")]),
      'collection "recipe": a group "Details" takes "validationScope" true only',
    ],
    [
      "false on a tab",
      buildConfigWithLayout([
        {
          type: "tabs",
          tabs: [
            { label: "Basics", fields: ["title", "notes"] },
            buildScopedNode(
              { label: "Delivery", fields: ["servings", "vegan"] },
              false
            ) as never,
          ],
        },
      ]),
      'collection "recipe": a tab "Delivery" takes "validationScope" true only',
    ],
    [
      "the key on a part of a collection with document",
      buildConfigWithLayout([buildScopedNode(group)], (recipe) => {
        recipe.validationScope = "document"
      }),
      'collection "recipe": a group "Details" takes no "validationScope", as the collection checks the whole document',
    ],
    [
      "the key on a section",
      buildConfigWithLayout(rest, (recipe) => {
        Object.assign(recipe.admin.sections[0], { validationScope: true })
      }),
      'collection "recipe": a section takes no "validationScope"',
    ],
    [
      "the key on a row",
      buildConfigWithLayout([buildScopedNode({ type: "row", fields: rest })]),
      'collection "recipe": a row takes no "validationScope"',
    ],
    [
      "the key on a component node",
      buildConfigWithLayout([
        buildScopedNode({ type: "component", component: "all", fields: rest }),
      ]),
      'collection "recipe": a component takes no "validationScope"',
    ],
    [
      "the key on tabs in place of a tab",
      buildConfigWithLayout([
        buildScopedNode({
          type: "tabs",
          tabs: [
            { label: "One", fields: ["title", "notes"] },
            { label: "Two", fields: ["servings", "vegan"] },
          ],
        }),
      ]),
      'collection "recipe": tabs take no "validationScope"',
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
              type: "group",
              label: "Texts",
              fields: ["heading"],
            }),
          ],
        },
      ],
    }

    expect(findRegistryError(config)).toContain(
      'block "step": a group "Texts" takes no "validationScope", as a block is checked whole'
    )
  })
})

describe("prepareRegistry, on a singleton's rules over several scopes", () => {
  /**
   * Builds the test config with a rule of the settings, whose title is one scope and whose note
   * and recipe are another.
   *
   * @param shape - The fields the rule reads.
   * @param change - Changes the settings' config further, in place.
   * @returns The config.
   */
  const buildConfigWithRule = (
    shape: z.ZodRawShape,
    change: (settings: CollectionConfig) => void = () => undefined
  ) =>
    buildChangedConfig("settings", (settings) => {
      settings.serverValidation = z.object(shape).refine(() => true)
      change(settings)
    })

  const message =
    'collection "settings": "serverValidation" reads "featured_note", which is empty until its validation scope is saved, so the rule must take null for it'

  it("takes a rule inside one scope, whether or not it takes null", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          featured_note: z.string(),
          featured_recipe_id: z.string(),
        })
      )
    ).toBe("")
  })

  it("refuses a rule over two scopes at the field it takes no null for", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          title: z.string().nullable(),
          featured_note: z.string(),
        })
      )
    ).toContain(message)
  })

  it("refuses the field by what Zod does with null, though its schema has a name", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          title: z.string().nullable(),
          featured_note: z.string().meta({ id: "SettingsNote" }),
        })
      )
    ).toContain(message)
  })

  it("takes a rule that turns null into a text", () => {
    expect(
      findRegistryError(
        buildConfigWithRule({
          title: z.coerce.string(),
          featured_note: z.string().catch(""),
        })
      )
    ).toBe("")
  })

  it("checks the rule of a publish as well", () => {
    const config = buildChangedConfig("settings", (settings) => {
      settings.serverPublishValidation = z.object({
        title: z.string(),
        featured_note: z.string().nullable(),
      })
    })

    expect(findRegistryError(config)).toContain(
      'collection "settings": "serverPublishValidation" reads "title"'
    )
  })

  it("takes the same rule when every field accepts null, when the document is one scope, and in a list", () => {
    const shape = { title: z.string().nullable(), featured_note: z.string() }

    expect(
      findRegistryError(
        buildConfigWithRule({ ...shape, featured_note: z.string().nullable() })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildConfigWithRule(shape, (settings) => {
          settings.validationScope = "document"
        })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildConfigWithRule(shape, (settings) => {
          delete settings.singleton
        })
      )
    ).toBe("")
  })
})

describe("prepareRegistry, on a singleton checked whole", () => {
  const message =
    'collection "settings": "validationScope" "document" needs the required fields in one place, as their forms would block each other'

  /**
   * Builds the test config with the settings checked whole at every save, their title required beside
   * their note.
   *
   * @param change - Changes the settings' config further, in place.
   * @returns The config.
   */
  const buildWholeSettingsConfig = (
    change: (settings: CollectionConfig) => void = () => undefined
  ) =>
    buildChangedConfig("settings", (settings) => {
      settings.validationScope = "document"
      settings.fields!.title = {
        type: "text",
        label: "Title",
        serverValidation: z.string(),
      }
      change(settings)
    })

  it("refuses required fields in two drawers", () => {
    expect(findRegistryError(buildWholeSettingsConfig())).toContain(message)
  })

  it("takes them in one drawer, and on the singleton's page", () => {
    expect(
      findRegistryError(
        buildWholeSettingsConfig((settings) => {
          settings.admin.sections = [
            {
              key: "texts",
              label: "Texts",
              fields: ["title", "featured_note"],
            },
            { key: "recipe", label: "Recipe", fields: ["featured_recipe_id"] },
          ]
        })
      )
    ).toBe("")
    expect(
      findRegistryError(
        buildWholeSettingsConfig((settings) => {
          settings.admin.edit = "page"
        })
      )
    ).toBe("")
  })

  it("takes them in two sections of a list, whose document is edited whole", () => {
    expect(
      findRegistryError(
        buildWholeSettingsConfig((settings) => {
          delete settings.singleton
        })
      )
    ).toBe("")
  })
})
