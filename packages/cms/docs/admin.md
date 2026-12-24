# Pages and tables

This page explains how the plugin lays out the Admin's **Mostra** pages. It covers the routes that group collections into pages, each collection's table, where a row is edited, and the widgets you can add. The form's sections are in [Forms](./forms.md), the fields themselves in [Fields](./fields.md), and inputs of your own in [Field components](./field-components.md).

## Routes

`admin.routes`, at the root of the config, is the tree of pages in the Admin. Routes lay out the pages. A collection describes its own fields, sections, table, and editing, wherever it stands in the tree. The tree only places collections and relates no data.

```ts
// src/cms/config.ts
admin: {
  routes: [
    { slug: "pages", collections: ["page"] },
    {
      slug: "site",
      label: "Site",
      collections: [
        "page_settings",
        {
          collection: "page_settings_segment",
          key: "homepages",
          pageSize: 20,
        },
      ],
      children: [
        { slug: "footer", collections: ["footer_settings"] },
      ],
    },
  ],
},
```

Without `admin.routes`, every collection becomes a top-level route under its own slug, in config order. To rearrange that default, set `admin.routes` to a function that takes `defaultRoutes`. The plugin runs the function once, when it reads the config.

### Route options

Each route is a `Route`:

- **`slug`** (string) - The route's address, in snake_case.
- **`collections`** (RouteEntry[]) - The collections the route's page shows, one or several.
- **`label`** (ConfigText, optional) - The route's name in **Mostra**, required on a route of several collections. Default: on a route of one collection, that collection's page label.
- **`description`** (ConfigText, optional) - The text under the route's name in **Mostra**, and under the page heading on a route of one list. Default: on a route of one collection, that collection's description in **Mostra**.
- **`children`** (Route[], optional) - The routes under this route's page.

**Mostra** lists the top-level routes in config order, each by its `label`. A route's page draws each collection by its kind: a list as a table, a singleton as its sections. Every collection stands on exactly one route.

On a route that shows one list, the child routes are buttons on the list's table. On any other route, the child routes are listed under the route's collections. The breadcrumbs follow the tree.

### Route entries

Each entry of `collections` is either the slug of a collection or an object that names the collection:

```ts
// src/cms/config.ts, in a route
collections: [
  "page_settings",
  {
    collection: "page_settings_segment",
    key: "homepages",
    pageSize: 20,
  },
]
```

- **`collection`** (string) - The collection's slug.
- **`key`** (string, optional) - The entry's name on the page and in the table's address. Default: the collection's slug.
- **`position`** (`ColumnPosition`, optional) - The page column a list stands in: `ColumnPosition.MAIN` or `ColumnPosition.SIDE`.
- **`label`** (ConfigText, optional) - The heading of a list's table on that page. Default: the collection's plural label.
- **`description`** (ConfigText, optional) - The description of a list's table on that page. Default: the collection's `admin.description`.
- **`columns`**, **`defaultSort`**, **`pageSize`**, **`filters`** (as in the table options, optional) - The settings of a list's table, for that page alone, as [Table options](#table-options) describes them. Default: the collection's `admin.table` keys.

A singleton keeps the columns, order, and headings of its sections on every route, so a singleton's entry takes none of these options.

### Page addresses

| Page | Address |
|---|---|
| A route's page | `/app/cms/<slug>` |
| A list's document | `/app/cms/<slug>/<collection>/<id>` |
| A table's **Create** and **Add** | `/app/cms/<slug>/tables/<key>/create` |
| A row edited in a drawer | `/app/cms/<slug>/tables/<key>/<id>/edit` |
| A singleton's section in a drawer | `/app/cms/<slug>/sections/<singleton>/<section>/edit` |
| A singleton's page | `/app/cms/<slug>/<singleton>/singleton` |
| A singleton's section on a page of its own | `/app/cms/<slug>/<singleton>/singleton/<section>` |

The `<slug>` in a document's address is the route's slug, whatever the collection's own slug is. In the example above, a document of `page` opens at `/app/cms/pages/page/<id>`.

Each section of a singleton has one of the last three addresses, as [Section editing](./collections.md#section-editing) explains. The `<section>` is the section's `key`. The word `singleton` stands in place of the document's id, so the address works before the first save, when the document has no id yet.

`@mostrajs/cms/admin-extensions` exports that word as `SINGLETON_ID`. Build your links with it, as this link in a [widget](#widgets) does:

```tsx
import { Link } from "react-router-dom"
import { SINGLETON_ID } from "@mostrajs/cms/admin-extensions"

// the FAQ section of the product_page singleton,
// on the route "settings"
<Link to={`/cms/settings/product_page/${SINGLETON_ID}/faq`}>
  Edit the FAQ
</Link>
```

An address works only for the way its section is edited. The drawer address of a section edited on a page shows the Admin's error page.

### Route errors

- A route without a snake_case slug, or with a slug another route has.
- A route with no collections.
- An entry that names no collection.
- A collection on two routes, or twice on one route.
- A route with several collections and no `label`.
- A singleton's entry that gives a list's option: `position`, `label`, `description`, `columns`, `defaultSort`, `pageSize` or `filters`.
- A list's entry whose table, with the entry's settings in place, breaks a rule in [Table errors](#table-errors).
- Two collections on one page with the same key.
- A collection on no route.

### Table buttons

The buttons in the header of a list's table come from the collection's `admin.actions`. By default, they are:

1. One button for each child of the route, in order, when the route shows that list alone.
2. **Create**.

An array of actions replaces the defaults. A function that takes `defaultActions` can keep, reorder, remove, or add buttons. The plugin runs the function once, when it reads the config:

```ts
// src/cms/config.ts, in a collection, with ActionType from "@mostrajs/cms"
{
  slug: "page",
  admin: {
    actions: ({ defaultActions }) => [
      ...defaultActions,
      { type: ActionType.LINK, label: "Import", to: "/import-pages" },
    ],
  },
}
```

Each action is a `CollectionAction`, one of:

- **`{ type: ActionType.CREATE }`** - the **Create** button.
- **`{ type: ActionType.COLLECTION, collection: "<slug>" }`** - opens the page of the route that holds that collection. The button shows the collection's page label.
- **`{ type: ActionType.ROUTE, route: "<slug>" }`** - opens the route's page. The button shows the route's label.
- **`{ type: ActionType.LINK, label, to }`** - opens `to`, any Admin path that starts with `/`. The `label` is a `ConfigText`, like any other text in the config.

A singleton takes no actions, because it has no table.

### Action errors

- An unknown `type`.
- A `collection` on no route.
- A `route` that does not exist.
- A link without a `label` or an Admin path.
- A **Create** action given twice.

## Tables

`admin.table` lists the exact columns of a collection's table, in order. `admin.edit` sets where an editor edits a row. Every table of the collection, on any route, edits rows this way:

```ts
// src/cms/config.ts, with EditMode from "@mostrajs/cms"
{
  slug: "page_settings_segment",
  admin: {
    useAsTitle: "segment_id",
    edit: EditMode.DRAWER,
    table: {
      columns: [
        { field: "segment_id", label: "Market" },
        { field: "homepage_id" },
        { system: "updated_at" },
      ],
      defaultSort: { column: "segment_id", direction: "asc" },
      filters: ["segment_id"],
    },
  },
}
```

A singleton takes no `admin.table`, because it has no table. Its `admin.edit` sets where its sections are edited, as [Section editing](./collections.md#section-editing) explains.

### Table options

`admin.table` is a `TableConfig`:

- **`columns`** (TableColumn[]) - The table's exact columns, in order.
- **`defaultSort`** ({ column: string; direction: "asc" | "desc" }, optional) - Orders the table until an editor sorts it.
- **`pageSize`** (number, optional) - The number of rows on a page of the table, from 1 to 100.
- **`filters`** (string[], optional) - The fields an editor can filter the table by, besides the status.

A column is one of:

- **`{ field, label?, sortable? }`** - a field's value, drawn by the field's type. A select shows the label of its option, and a relationship the title of its target. `label` replaces the field's label as the heading, and `sortable: false` keeps an editor from sorting by the column.
- **`{ system, label? }`** - a column the plugin provides: `id`, `mostra_status`, `mostra_published_version`, `created_at` or `updated_at`. `label` replaces the plugin's heading.

The table keeps the filter values in the URL. The values a filter offers depend on the field:

- A `select` field filters by its options.
- A `boolean` field filters by yes or no.

Without `admin.table`, the table shows:

- the `useAsTitle` field, or the id when the collection has no `useAsTitle`
- the status, for a collection with drafts
- `updated_at`

`useAsTitle` sets a document's title and does not add a column.

### Editing a row

In a list, `admin.edit` takes one of the members of `EditMode`:

- **`EditMode.PAGE`** - a row opens the document's page with the form and the areas. If the collection has drafts, the page also shows the status and history. The collection needs a route in `admin.routes`, which each collection has by default. This is the default.
- **`EditMode.DRAWER`** - a row opens a drawer over the table. The drawer saves the document's fields live and has no status, publish actions, history, or blocks, so the collection cannot have drafts or areas. You delete a row from the table, after a confirmation.

### Table errors

- A column that names no field.
- A column of a `richtext` field, or of a field that is not a scalar column.
- A column shown twice.
- A `defaultSort` that names no sortable column of the table.
- A `defaultSort` with a direction other than `asc` or `desc`.
- A `pageSize` that is not a whole number from 1 to 100.
- A filter that is not a `select` or `boolean` field.
- A filter named `q`, `order` or `offset`.
- A filter given twice.
- An `admin.edit` that is no member of `EditMode`: `admin "edit" needs "page" or "drawer"`.
- A drawer for a collection with `drafts: true`: `admin "edit" "drawer" takes no "drafts: true", as a drawer shows no status and cannot publish`.
- A drawer for a collection with `areas`: `admin "edit" "drawer" cannot have areas, as a drawer has no blocks`.

## Widgets

The plugin's pages have their own widget zones. You add a widget to them as to any page of Medusa's Admin, with one of the zones below.

> [!NOTE]
> [Admin Widgets](https://docs.medusajs.com/learn/fundamentals/admin/widgets) in Medusa's docs explains how a widget is written and placed.

| Zone | Where the widget stands | The widget's `data` |
|---|---|---|
| `cms.route.details` | A route's page, under the route's collections | `RouteWidgetData` |
| `cms.route.details.side` | The side column of a route's page | `RouteWidgetData` |
| `cms.document.details` | A document's page, under the form | `DocumentWidgetData` |
| `cms.document.details.side` | The side column of a document's page, under the document's status and history | `DocumentWidgetData` |

Every route's page shares the two route zones, and every document's page shares the two document zones. So a widget checks the slug in its `data` and returns `null` on the pages where it does not belong.

In its column, a widget follows the plugin's own cards, tables, and form. The page's **Customize layout** arranges your widgets. The plugin's own sections stay where the config puts them.

### Widget data

`@mostrajs/cms/admin-extensions` exports both types. The labels already come in the editor's language.

```ts
type RouteWidgetData = {
  route: { slug: string; label: string }
  collections: {
    slug: string
    labels: { singular: string; plural: string }
    singleton: boolean
    document?: { id: string; [column: string]: unknown } | null
  }[]
}
```

`collections` holds the collections the page shows, in the page's order. A singleton also carries `document`, which holds the columns of the singleton's document, or `null` until an editor first saves it. A list carries no `document`, so a widget that needs the list's documents reads them itself.

```ts
type DocumentWidgetData = {
  collection: {
    slug: string
    labels: { singular: string; plural: string }
  }
  document: { id: string; [column: string]: unknown }
}
```

`document` holds the document's `id` and columns, as the document's page read them.

> [!NOTE]
> `document` is the stored row. When a published document has changes waiting, `document` holds the published content, not the draft. It never holds what the editor is typing.

The document zones stand on every page that edits a document:

- **A list's document** has them on its page. A row edited in a drawer has no zone.
- **A singleton** has them on its page and on each section's own page, once the document is saved for the first time. A section edited in a drawer has no zone.

On a route's page, a widget reads a singleton's content through `collections[].document`.

A widget stands outside the document's form and takes no part when an editor saves the document.

### Typing the zones

The types at the package root declare the zones in Medusa's `InjectionZoneRegistry`, and `defineWidgetConfig` reads the zones from there. `medusa develop` and `medusa build` write `.medusa/types/augmentation-refs.d.ts` in your project. That file references the root types of each installed plugin, including this one.

TypeScript in your Admin knows the zones once that file is part of the program. If `src/admin/tsconfig.json` does not include the file, add it. Otherwise, the typecheck rejects `cms.document.details` as an unknown zone.

```jsonc
// src/admin/tsconfig.json
{
  // ...
  "include": [".", "../../.medusa/types/augmentation-refs.d.ts"]
}
```

### Example widgets

This widget stands on the route that shows the `page_settings` singleton, and returns `null` on every other route:

```tsx
// src/admin/widgets/page-settings-preview.tsx
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { DetailWidgetProps } from "@medusajs/framework/types"
import { Container } from "@medusajs/ui"
import type { RouteWidgetData } from "@mostrajs/cms/admin-extensions"

const PageSettingsPreview = ({
  data,
}: DetailWidgetProps<RouteWidgetData>) => {
  const settings = data.collections.find(
    ({ slug }) => slug === "page_settings"
  )

  if (!settings) {
    return null
  }

  return <Container>...</Container>
}

export const config = defineWidgetConfig({
  zone: "cms.route.details",
})

export default PageSettingsPreview
```

This widget shows the storefront address of a `page` document on that document's page:

```tsx
// src/admin/widgets/page-address.tsx
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, Text } from "@medusajs/ui"
import type { DocumentWidgetData } from "@mostrajs/cms/admin-extensions"

const PageAddressWidget = ({
  data,
}: DetailWidgetProps<DocumentWidgetData>) => {
  if (data.collection.slug !== "page") {
    return null
  }

  const slug =
    typeof data.document.slug === "string" ? data.document.slug : null

  return (
    <Container className="px-6 py-4">
      <Heading level="h2">Storefront address</Heading>
      <Text size="small" className="text-ui-fg-subtle">
        {slug ? `/${slug}` : "No address until the page has a slug"}
      </Text>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "cms.document.details",
})

export default PageAddressWidget
```

`document` types its columns as `unknown`, so the widget narrows the column it reads. `document` is the stored row. So for a published page, the widget shows the address the Store API serves until an editor publishes a new slug.
