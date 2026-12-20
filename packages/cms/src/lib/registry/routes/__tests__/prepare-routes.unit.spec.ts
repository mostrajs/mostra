import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../definition/prepare-registry"
import type { RegistryRoute } from "../../admin-shared/types/route"
import type { LayoutSectionConfig } from "../../../config/admin-shared/types/layout"
import type { Route } from "../../../config/admin-shared/types/route"
import type { Config } from "../../../config/types/config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"

/** The test config's settings section, holding every field of the singleton. */
const SETTINGS_MAIN: LayoutSectionConfig = {
  key: "main",
  label: "Settings",
  fields: ["title", "featured_note", "featured_recipe_id"],
}

/** The links' table, resolved: the collection's own `admin.table`. */
const LINKS_TABLE = {
  columns: [{ field: "label" }, { field: "url" }, { system: "updated_at" }],
  defaultSort: { column: "label", direction: "asc" },
}

/**
 * Builds the test config with the given routes, or none. Given routes, the config leaves the FAQ out,
 * so the routes need not reach it.
 *
 * @param routes - The routes; the test config's own when left out, none when `null`.
 * @returns The config.
 */
const buildConfigWithRoutes = (
  routes?: NonNullable<Config["admin"]>["routes"] | null
): Config => {
  const config = buildTestConfig()

  if (routes === null) {
    delete config.admin!.routes
  } else if (routes !== undefined) {
    config.admin = { ...config.admin, routes }
    config.collections = config.collections.filter(({ slug }) => slug !== "faq")
  }

  return config
}

/**
 * Gives the test singleton sections.
 *
 * @param config - The config, changed in place.
 * @param sections - The singleton's sections.
 * @returns The config.
 */
const addSettingsSections = (
  config: Config,
  sections: LayoutSectionConfig[]
): Config => {
  const settings = config.collections.find(({ slug }) => slug === "settings")!
  settings.admin = { ...settings.admin, sections }

  return config
}

/**
 * Reduces a route to what a test compares: its slug, its label, its parent, its collections and its
 * children.
 *
 * @param route - The route.
 * @returns The route's parts, in that order.
 */
const describeRoute = (route: RegistryRoute) => [
  route.slug,
  route.label,
  route.parent,
  route.collections.map(({ collection }) => collection),
  route.children,
]

describe("prepareRoutes", () => {
  it("makes every collection a top-level route of its own slug without routes, named by its page label", () => {
    const registry = prepareRegistry(buildConfigWithRoutes(null))

    expect(registry.routes.map(describeRoute)).toEqual([
      ["recipe", "Recipes", undefined, ["recipe"], []],
      ["tag", "Tags", undefined, ["tag"], []],
      ["settings", "Settings", undefined, ["settings"], []],
      ["faq", "FAQ", undefined, ["faq"], []],
      ["settings_link", "Links", undefined, ["settings_link"], []],
    ])
    expect(registry.collections.recipe.admin.route).toBe("recipe")
  })

  it("shows the settings and their links on one route, the links' table the collection's own", () => {
    const registry = prepareRegistry(buildConfigWithRoutes())

    expect(
      registry.routes.find(({ slug }) => slug === "settings")
    ).toMatchObject({
      label: "Settings",
      collections: [
        { collection: "settings", key: "settings" },
        {
          collection: "settings_link",
          key: "settings_link",
          position: "main",
          table: LINKS_TABLE,
        },
      ],
    })
    expect(registry.collections.settings_link.admin.route).toBe("settings")
  })

  it("places a list, a route of the settings and their links under it, and a list beside, in the tree's order", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        {
          slug: "recipes",
          collections: ["recipe"],
          children: [
            {
              slug: "site_settings",
              label: "Site settings",
              collections: ["settings", "settings_link"],
            },
          ],
        },
        { slug: "tags", collections: ["tag"] },
      ])
    )

    expect(registry.routes.map(describeRoute)).toEqual([
      ["recipes", "Recipes", undefined, ["recipe"], ["site_settings"]],
      [
        "site_settings",
        "Site settings",
        "recipes",
        ["settings", "settings_link"],
        [],
      ],
      ["tags", "Tags", undefined, ["tag"], []],
    ])
    expect(registry.collections.recipe.admin.route).toBe("recipes")
    expect(registry.collections.settings_link.admin.route).toBe("site_settings")
  })

  it("resolves a route of several collections: its label, a list's heading, table and column, a singleton's key alone", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        {
          slug: "kitchen",
          label: ({ t }) => t("kitchen.label"),
          description: "Recipes and settings",
          collections: [
            "settings",
            {
              collection: "recipe",
              key: "dishes",
              label: ({ t }) => t("kitchen.dishes"),
              description: "What we cook",
              position: "side",
              pageSize: 5,
            },
            "tag",
          ],
          children: [{ slug: "links", collections: ["settings_link"] }],
        },
      ])
    )

    expect(registry.routes[0]).toEqual({
      slug: "kitchen",
      label: { type: "translation", key: "kitchen.label", ns: "cms-test" },
      description: "Recipes and settings",
      collections: [
        { collection: "settings", key: "settings" },
        {
          collection: "recipe",
          key: "dishes",
          label: { type: "translation", key: "kitchen.dishes", ns: "cms-test" },
          description: "What we cook",
          position: "side",
          table: {
            ...registry.collections.recipe.admin.table,
            pageSize: 5,
          },
        },
        {
          collection: "tag",
          key: "tag",
          position: "main",
          table: registry.collections.tag.admin.table,
        },
      ],
      parent: undefined,
      children: ["links"],
    })
    expect(registry.collections.settings.admin.route).toBe("kitchen")
  })

  it("puts a list entry's settings over its collection's table, its column labels prepared", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        { slug: "recipe", collections: ["recipe"] },
        { slug: "tag", collections: ["tag"] },
        {
          slug: "settings",
          label: "Settings",
          collections: [
            "settings",
            {
              collection: "settings_link",
              columns: [{ field: "label" }, { field: "url", label: "Address" }],
              pageSize: 10,
            },
          ],
        },
      ])
    )

    expect(registry.routes[2].collections[1].table).toEqual({
      columns: [{ field: "label" }, { field: "url", label: "Address" }],
      defaultSort: { column: "label", direction: "asc" },
      pageSize: 10,
    })
  })

  it("gives a list's table the route's children as buttons only when the route shows that list alone", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        {
          slug: "recipes",
          collections: ["recipe"],
          children: [{ slug: "settings", collections: ["settings"] }],
        },
        {
          slug: "kitchen",
          label: "Kitchen",
          collections: ["tag", "settings_link"],
        },
      ])
    )

    expect(registry.collections.recipe.admin.actions).toEqual([
      { type: "route", route: "settings" },
      { type: "create" },
    ])
    expect(registry.collections.tag.admin.actions).toEqual([{ type: "create" }])
  })

  it("lists a singleton's route's children, which stand under its sections", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        { slug: "recipe", collections: ["recipe"] },
        {
          slug: "settings",
          collections: ["settings"],
          children: [{ slug: "tag", collections: ["tag"] }],
        },
        { slug: "links", collections: ["settings_link"] },
      ])
    )

    expect(
      registry.routes.find(({ slug }) => slug === "settings")?.children
    ).toEqual(["tag"])
  })

  it("runs a routes function once, on a copy of the default", () => {
    const routes = jest.fn(({ defaultRoutes }: { defaultRoutes: Route[] }) => {
      defaultRoutes[0].collections.push("tag")

      return [...defaultRoutes].reverse().map((route) => ({
        ...route,
        collections: route.collections.filter(
          (entry, index) => index === 0 || entry !== "tag"
        ),
      }))
    })
    const registry = prepareRegistry(buildConfigWithRoutes(routes))

    expect(routes).toHaveBeenCalledTimes(1)
    expect(registry.routes.map(({ slug }) => slug)).toEqual([
      "settings_link",
      "settings",
      "tag",
      "recipe",
    ])
  })

  it("keeps a singleton's sections in their order, each in its column", () => {
    const config = addSettingsSections(buildConfigWithRoutes(), [
      { key: "note", label: "Note", fields: ["featured_note"] },
      {
        key: "title",
        label: "Title",
        fields: ["title", "featured_recipe_id"],
        position: "side",
      },
    ])

    expect(
      prepareRegistry(config).collections.settings.admin.sections.map(
        ({ key, position }) => [key, position]
      )
    ).toEqual([
      ["note", "main"],
      ["title", "side"],
    ])
  })

  it.each<[string, () => Config, string]>([
    [
      "a route list that is no list",
      () => buildConfigWithRoutes((() => "recipe") as unknown as () => Route[]),
      'admin "routes" must be a list of routes',
    ],
    [
      "a route without a slug",
      () =>
        buildConfigWithRoutes([
          { collections: ["recipe"] } as unknown as Route,
        ]),
      'admin "routes": a route needs a "slug" of text',
    ],
    [
      "a slug not snake_case",
      () =>
        buildConfigWithRoutes([{ slug: "Recipes", collections: ["recipe"] }]),
      'admin "routes": route "Recipes": not snake_case, or repeated',
    ],
    [
      "a slug twice in the tree",
      () =>
        buildConfigWithRoutes([
          {
            slug: "recipes",
            collections: ["recipe"],
            children: [{ slug: "recipes", collections: ["tag"] }],
          },
        ]),
      'admin "routes" route "recipes" children: route "recipes": not snake_case, or repeated',
    ],
    [
      "a route naming no collection",
      () => buildConfigWithRoutes([{ slug: "nope", collections: ["nope"] }]),
      'admin "routes": route "nope" "collection" "nope" is not a collection',
    ],
    [
      "a collection on two routes",
      () =>
        buildConfigWithRoutes([
          { slug: "recipes", collections: ["recipe"] },
          { slug: "cooking", collections: ["recipe"] },
        ]),
      '"recipe" is on two routes; its documents have one address',
    ],
    [
      "a route without collections",
      () => buildConfigWithRoutes([{ slug: "recipe" } as Route]),
      'admin "routes": route "recipe" "collections" must be a list of one collection at least',
    ],
    [
      "a route of no collections",
      () =>
        buildConfigWithRoutes([
          { slug: "site", label: "Site", collections: [] },
        ]),
      'route "site" "collections" must be a list of one collection at least',
    ],
    [
      "a route of several collections without a label",
      () =>
        buildConfigWithRoutes([
          { slug: "site", collections: ["recipe", "tag"] },
          { slug: "settings", collections: ["settings", "settings_link"] },
        ]),
      'admin "routes" route "site" needs a "label", as it shows several collections',
    ],
    [
      "a collection twice on one route",
      () =>
        buildConfigWithRoutes([
          { slug: "site", label: "Site", collections: ["recipe", "recipe"] },
        ]),
      '"recipe" is on two routes; its documents have one address',
    ],
    [
      "a singleton's entry with a list's key",
      () =>
        buildConfigWithRoutes([
          { slug: "recipe", collections: ["recipe"] },
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "settings", label: "Settings", pageSize: 5 },
              "tag",
              "settings_link",
            ],
          },
        ]),
      'route "site" collection "settings" is a singleton, whose sections keep their own columns and headings and which has no table: leave label, pageSize out',
    ],
    [
      "a list's entry in an unknown column",
      () =>
        buildConfigWithRoutes([
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "recipe", position: "top" as "main" },
              "tag",
              "settings",
              "settings_link",
            ],
          },
        ]),
      'route "site" collection "recipe" "position" must be main or side',
    ],
    [
      "a list's entry whose table names no field",
      () =>
        buildConfigWithRoutes([
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "recipe", columns: [{ field: "nope" }] },
              "tag",
              "settings",
              "settings_link",
            ],
          },
        ]),
      'route "site" collection "recipe": table column [0] "field" "nope" is not a field',
    ],
    [
      "a list's entry whose columns leave out the collection's first order",
      () =>
        buildConfigWithRoutes([
          { slug: "recipe", collections: ["recipe"] },
          { slug: "tag", collections: ["tag"] },
          {
            slug: "settings",
            label: "Settings",
            collections: [
              "settings",
              { collection: "settings_link", columns: [{ field: "url" }] },
            ],
          },
        ]),
      'collection "settings_link": table defaultSort "label" is no sortable column of the table',
    ],
    [
      "a key two collections of a page share",
      () =>
        buildConfigWithRoutes([
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "recipe", key: "tag" },
              "tag",
              "settings",
              "settings_link",
            ],
          },
        ]),
      'route "site" collection "tag" takes the key "tag", which another collection of the page has',
    ],
    [
      "a collection on no route",
      () =>
        buildConfigWithRoutes([
          { slug: "recipe", collections: ["recipe"] },
          { slug: "settings", collections: ["settings"] },
          { slug: "links", collections: ["settings_link"] },
        ]),
      'admin "routes": "tag" stands on no route, so the Admin cannot reach it',
    ],
    [
      "a section naming another collection, as table sections did",
      () =>
        addSettingsSections(buildConfigWithRoutes(), [
          SETTINGS_MAIN,
          {
            type: "table",
            collection: "settings_link",
            label: "Links",
          } as unknown as LayoutSectionConfig,
        ]),
      'collection "settings": admin section [1] lays out its own fields alone: show another collection\'s table on a route',
    ],
  ])("refuses %s", (_name, build, message) => {
    expect(findRegistryError(build())).toContain(message)
  })

  it.each<[string, LayoutSectionConfig[], string]>([
    [
      "missing",
      [
        {
          label: "Settings",
          fields: ["title", "featured_note", "featured_recipe_id"],
        } as LayoutSectionConfig,
      ],
      'admin section [0] needs a "key" of text',
    ],
    [
      "one key twice",
      [
        { key: "main", label: "Title", fields: ["title"] },
        {
          key: "main",
          label: "Note",
          fields: ["featured_note", "featured_recipe_id"],
        },
      ],
      'admin section key "main" is taken by another section',
    ],
  ])("refuses a section key that is %s", (_name, sections, message) => {
    expect(
      findRegistryError(addSettingsSections(buildConfigWithRoutes(), sections))
    ).toContain(message)
  })
})
