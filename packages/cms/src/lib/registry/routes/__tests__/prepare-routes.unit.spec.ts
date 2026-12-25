import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../definition/prepare-registry"
import type { RegistryRoute } from "../../admin-shared/types/route"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import type { LayoutSectionConfig } from "../../../config/admin-shared/types/layout"
import type { Route } from "../../../config/admin-shared/types/route"
import type { Config } from "../../../config/types/config"
import { findRegistryError } from "../../../__tests__/utils/find-registry-error"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"
import { ActionType } from "../../../config/admin-shared/constants/action-type"

/** The test config's site settings section, holding every field of the singleton. */
const SITE_SETTINGS_MAIN: LayoutSectionConfig = {
  key: "main",
  label: "Site settings",
  fields: ["title", "announcement", "featured_post_id"],
}

/** The links' table, resolved: the collection's own `admin.table`. */
const LINKS_TABLE = {
  columns: [{ field: "label" }, { field: "url" }, { system: "updated_at" }],
  defaultSort: { column: "label", direction: "asc" },
}

/** The collections a test's own routes place. */
const ROUTED_COLLECTIONS = ["post", "post_tag", "site_settings", "menu_link"]

/**
 * Takes the author out of the post, as its collection is left out with the others no test route places.
 *
 * @param post - The post's config, changed in place.
 */
const removePostAuthor = (post: CollectionConfig) => {
  delete post.fields!.author_id
  post.admin.sections = post.admin.sections.map((section) => ({
    ...section,
    fields: section.fields.filter((field) => field !== "author_id"),
  }))
}

/**
 * Builds the test config with the given routes, or none. Given routes, the config keeps only the
 * collections in `ROUTED_COLLECTIONS`, so the routes need not reach the others.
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
    config.collections = config.collections.filter(({ slug }) =>
      ROUTED_COLLECTIONS.includes(slug)
    )
    removePostAuthor(config.collections[0])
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
const addSiteSettingsSections = (
  config: Config,
  sections: LayoutSectionConfig[]
): Config => {
  const siteSettings = config.collections.find(
    ({ slug }) => slug === "site_settings"
  )!
  siteSettings.admin = { ...siteSettings.admin, sections }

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
      ["post", "Posts", undefined, ["post"], []],
      ["post_tag", "Tags", undefined, ["post_tag"], []],
      ["site_settings", "Site settings", undefined, ["site_settings"], []],
      ["footer", "Footer", undefined, ["footer"], []],
      ["menu_link", "Links", undefined, ["menu_link"], []],
      ["page", "Pages", undefined, ["page"], []],
      ["product_page", "Product pages", undefined, ["product_page"], []],
      [
        "product_settings",
        "Product settings",
        undefined,
        ["product_settings"],
        [],
      ],
      ["post_author", "Authors", undefined, ["post_author"], []],
    ])
    expect(registry.collections.post.admin.route).toBe("post")
  })

  it("shows the site settings and their links on one route, the links' table the collection's own", () => {
    const registry = prepareRegistry(buildConfigWithRoutes())

    expect(
      registry.routes.find(({ slug }) => slug === "site_settings")
    ).toMatchObject({
      label: "Settings",
      collections: [
        { collection: "site_settings", key: "site_settings" },
        {
          collection: "menu_link",
          key: "menu_link",
          position: ColumnPosition.MAIN,
          table: LINKS_TABLE,
        },
      ],
    })
    expect(registry.collections.menu_link.admin.route).toBe("site_settings")
  })

  it("places a list, a route of the site settings and their links under it, and a list beside, in the tree's order", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        {
          slug: "posts",
          collections: ["post"],
          children: [
            {
              slug: "site_settings",
              label: "Site settings",
              collections: ["site_settings", "menu_link"],
            },
          ],
        },
        { slug: "post_tags", collections: ["post_tag"] },
      ])
    )

    expect(registry.routes.map(describeRoute)).toEqual([
      ["posts", "Posts", undefined, ["post"], ["site_settings"]],
      [
        "site_settings",
        "Site settings",
        "posts",
        ["site_settings", "menu_link"],
        [],
      ],
      ["post_tags", "Tags", undefined, ["post_tag"], []],
    ])
    expect(registry.collections.post.admin.route).toBe("posts")
    expect(registry.collections.menu_link.admin.route).toBe("site_settings")
  })

  it("resolves a route of several collections: its label, a list's heading, table and column, a singleton's key alone", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        {
          slug: "blog",
          label: ({ t }) => t("blog.label"),
          description: "Posts and settings",
          collections: [
            "site_settings",
            {
              collection: "post",
              key: "articles",
              label: ({ t }) => t("blog.articles"),
              description: "What we write",
              position: ColumnPosition.SIDE,
              pageSize: 5,
            },
            "post_tag",
          ],
          children: [{ slug: "links", collections: ["menu_link"] }],
        },
      ])
    )

    expect(registry.routes[0]).toEqual({
      slug: "blog",
      label: { type: "translation", key: "blog.label", ns: "cms-test" },
      description: "Posts and settings",
      collections: [
        { collection: "site_settings", key: "site_settings" },
        {
          collection: "post",
          key: "articles",
          label: { type: "translation", key: "blog.articles", ns: "cms-test" },
          description: "What we write",
          position: ColumnPosition.SIDE,
          table: {
            ...registry.collections.post.admin.table,
            pageSize: 5,
          },
        },
        {
          collection: "post_tag",
          key: "post_tag",
          position: ColumnPosition.MAIN,
          table: registry.collections.post_tag.admin.table,
        },
      ],
      parent: undefined,
      children: ["links"],
    })
    expect(registry.collections.site_settings.admin.route).toBe("blog")
  })

  it("puts a list entry's settings over its collection's table, its column labels prepared", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        { slug: "post", collections: ["post"] },
        { slug: "post_tag", collections: ["post_tag"] },
        {
          slug: "site_settings",
          label: "Settings",
          collections: [
            "site_settings",
            {
              collection: "menu_link",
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
          slug: "posts",
          collections: ["post"],
          children: [{ slug: "site_settings", collections: ["site_settings"] }],
        },
        {
          slug: "blog",
          label: "Blog",
          collections: ["post_tag", "menu_link"],
        },
      ])
    )

    expect(registry.collections.post.admin.actions).toEqual([
      { type: ActionType.ROUTE, route: "site_settings" },
      { type: ActionType.CREATE },
    ])
    expect(registry.collections.post_tag.admin.actions).toEqual([
      { type: ActionType.CREATE },
    ])
  })

  it("lists a singleton's route's children, which stand under its sections", () => {
    const registry = prepareRegistry(
      buildConfigWithRoutes([
        { slug: "post", collections: ["post"] },
        {
          slug: "site_settings",
          collections: ["site_settings"],
          children: [{ slug: "post_tag", collections: ["post_tag"] }],
        },
        { slug: "links", collections: ["menu_link"] },
      ])
    )

    expect(
      registry.routes.find(({ slug }) => slug === "site_settings")?.children
    ).toEqual(["post_tag"])
  })

  it("runs a routes function once, on a copy of the default", () => {
    const routes = jest.fn(({ defaultRoutes }: { defaultRoutes: Route[] }) => {
      defaultRoutes[0].collections.push("post_tag")

      return [...defaultRoutes].reverse().map((route) => ({
        ...route,
        collections: route.collections.filter(
          (entry, index) => index === 0 || entry !== "post_tag"
        ),
      }))
    })
    const registry = prepareRegistry(buildConfigWithRoutes(routes))

    expect(routes).toHaveBeenCalledTimes(1)
    expect(registry.routes.map(({ slug }) => slug)).toEqual([
      "menu_link",
      "site_settings",
      "post_tag",
      "post",
    ])
  })

  it("keeps a singleton's sections in their order, each in its column", () => {
    const config = addSiteSettingsSections(buildConfigWithRoutes(), [
      { key: "announcement", label: "Announcement", fields: ["announcement"] },
      {
        key: "title",
        label: "Title",
        fields: ["title", "featured_post_id"],
        position: ColumnPosition.SIDE,
      },
    ])

    expect(
      prepareRegistry(config).collections.site_settings.admin.sections.map(
        ({ key, position }) => [key, position]
      )
    ).toEqual([
      ["announcement", ColumnPosition.MAIN],
      ["title", ColumnPosition.SIDE],
    ])
  })

  it.each<[string, () => Config, string]>([
    [
      "a route list that is no list",
      () => buildConfigWithRoutes((() => "post") as unknown as () => Route[]),
      'admin "routes" must be a list of routes',
    ],
    [
      "a route without a slug",
      () =>
        buildConfigWithRoutes([{ collections: ["post"] } as unknown as Route]),
      'admin "routes": a route needs a "slug" of text',
    ],
    [
      "a slug not snake_case",
      () => buildConfigWithRoutes([{ slug: "Posts", collections: ["post"] }]),
      'admin "routes": route "Posts": not snake_case, or repeated',
    ],
    [
      "a slug twice in the tree",
      () =>
        buildConfigWithRoutes([
          {
            slug: "posts",
            collections: ["post"],
            children: [{ slug: "posts", collections: ["post_tag"] }],
          },
        ]),
      'admin "routes" route "posts" children: route "posts": not snake_case, or repeated',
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
          { slug: "posts", collections: ["post"] },
          { slug: "writing", collections: ["post"] },
        ]),
      '"post" is on two routes; its documents have one address',
    ],
    [
      "a route without collections",
      () => buildConfigWithRoutes([{ slug: "post" } as Route]),
      'admin "routes": route "post" "collections" must be a list of one collection at least',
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
          { slug: "site", collections: ["post", "post_tag"] },
          {
            slug: "site_settings",
            collections: ["site_settings", "menu_link"],
          },
        ]),
      'admin "routes" route "site" needs a "label", as it shows several collections',
    ],
    [
      "a collection twice on one route",
      () =>
        buildConfigWithRoutes([
          { slug: "site", label: "Site", collections: ["post", "post"] },
        ]),
      '"post" is on two routes; its documents have one address',
    ],
    [
      "a singleton's entry with a list's key",
      () =>
        buildConfigWithRoutes([
          { slug: "post", collections: ["post"] },
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "site_settings", label: "Settings", pageSize: 5 },
              "post_tag",
              "menu_link",
            ],
          },
        ]),
      'route "site" collection "site_settings" is a singleton, whose sections keep their own columns and headings and which has no table: leave label, pageSize out',
    ],
    [
      "a list's entry in an unknown column",
      () =>
        buildConfigWithRoutes([
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "post", position: "top" as ColumnPosition.MAIN },
              "post_tag",
              "site_settings",
              "menu_link",
            ],
          },
        ]),
      'route "site" collection "post" "position" must be main or side',
    ],
    [
      "a list's entry whose table names no field",
      () =>
        buildConfigWithRoutes([
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "post", columns: [{ field: "nope" }] },
              "post_tag",
              "site_settings",
              "menu_link",
            ],
          },
        ]),
      'route "site" collection "post": table column [0] "field" "nope" is not a field',
    ],
    [
      "a list's entry whose columns leave out the collection's first order",
      () =>
        buildConfigWithRoutes([
          { slug: "post", collections: ["post"] },
          { slug: "post_tag", collections: ["post_tag"] },
          {
            slug: "site_settings",
            label: "Settings",
            collections: [
              "site_settings",
              { collection: "menu_link", columns: [{ field: "url" }] },
            ],
          },
        ]),
      'collection "menu_link": table defaultSort "label" is no sortable column of the table',
    ],
    [
      "a key two collections of a page share",
      () =>
        buildConfigWithRoutes([
          {
            slug: "site",
            label: "Site",
            collections: [
              { collection: "post", key: "post_tag" },
              "post_tag",
              "site_settings",
              "menu_link",
            ],
          },
        ]),
      'route "site" collection "post_tag" takes the key "post_tag", which another collection of the page has',
    ],
    [
      "a collection on no route",
      () =>
        buildConfigWithRoutes([
          { slug: "post", collections: ["post"] },
          { slug: "site_settings", collections: ["site_settings"] },
          { slug: "links", collections: ["menu_link"] },
        ]),
      'admin "routes": "post_tag" stands on no route, so the Admin cannot reach it',
    ],
    [
      "a section naming another collection, as table sections did",
      () =>
        addSiteSettingsSections(buildConfigWithRoutes(), [
          SITE_SETTINGS_MAIN,
          {
            type: "table",
            collection: "menu_link",
            label: "Links",
          } as unknown as LayoutSectionConfig,
        ]),
      'collection "site_settings": admin section [1] lays out its own fields alone: show another collection\'s table on a route',
    ],
  ])("refuses %s", (_name, build, message) => {
    expect(findRegistryError(build())).toContain(message)
  })

  it.each<[string, LayoutSectionConfig[], string]>([
    [
      "missing",
      [
        {
          label: "Site settings",
          fields: ["title", "announcement", "featured_post_id"],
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
          label: "Announcement",
          fields: ["announcement", "featured_post_id"],
        },
      ],
      'admin section key "main" is taken by another section',
    ],
  ])("refuses a section key that is %s", (_name, sections, message) => {
    expect(
      findRegistryError(
        addSiteSettingsSections(buildConfigWithRoutes(), sections)
      )
    ).toContain(message)
  })
})
