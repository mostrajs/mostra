# Forms

This page explains how a collection's form and a block's card lay out their fields. A section holds fields, and nodes inside it group fields, put them side by side, fold them, or split them into tabs. The config of a field is in [Fields](./fields.md), and an input of your own in [Field components](./field-components.md).

## Sections

`admin.sections` lays out a collection's form. Every field and every area sits in exactly one section.

```ts
// src/cms/config.ts, in a collection, with ColumnPosition from "@mostrajs/cms"
admin: {
  sections: [
    { key: "page", label: "Page", fields: ["title", "slug"] },
    {
      key: "content",
      label: "Content",
      fields: [],
      areas: ["sections"],
    },
    {
      key: "seo",
      label: "SEO",
      fields: ["seo_title", "og_image"],
      position: ColumnPosition.SIDE,
    },
  ],
},
```

A section is a `LayoutSectionConfig`:

- **`key`** (string) - The section's name, unique in the collection. In a singleton, it takes lowercase letters, digits, `_`, and `-` only.
- **`label`** (ConfigText, optional) - The section's heading.
- **`description`** (ConfigText, optional) - A text under the section's heading.
- **`fields`** (LayoutItemConfig[]) - The section's fields and [nodes](#nodes), in the order shown.
- **`areas`** (string[], optional) - The areas drawn after the section's fields.
- **`position`** (`ColumnPosition`, optional) - The column the section stands in: `ColumnPosition.MAIN`, or `ColumnPosition.SIDE` beside it. Default: `ColumnPosition.MAIN`.
- **`edit`** (`EditMode`, optional) - Where a section of a singleton is edited, as [Section editing](./collections.md#section-editing) explains. A list's section takes none. Default: the singleton's `admin.edit`.

A section without a `label` draws its fields with no heading, which suits the one section of a small form. Each section of a singleton needs a `label`, because the label titles the section's card and form.

A save checks the required fields of the sections it changes, not those of the whole form. [Validation scopes](./validation.md#validation-scopes) explains the rule and how to change it.

### Sections in the Admin

- A section lays out only the fields and areas of its own collection. A table of another collection stands on a route, beside the collection ([The Admin's routes](./admin.md#routes)).
- A document's page draws a card for each section under the page header, which holds **Save**.
- A singleton draws a card for each section on the route that shows it. Each card stands in its section's column, and **Edit** opens the section in a drawer or on a page, as [Section editing](./collections.md#section-editing) explains.
- A block's card can take sections, which have no `key`. The card draws the fields that sit in no section before the sections.

### Section errors

A message names the section as `admin section "<label>"`, or by its place, `admin section [<index>]`, when it has no label.

- A collection without sections: `admin needs "sections", at least one, that hold every field and area`.
- A section without a `key`: `admin section [<index>] needs a "key" of text`.
- A section with the `key` of another section: `admin section key "<key>" is taken by another section`.
- A section that names a `type` or a `collection`: `admin section [<index>] lays out its own fields alone: show another collection's table on a route, in admin "routes"`.
- A section that lists no fields or areas: `admin section "<label>" lists no fields or areas`.
- A name that is no field the form edits: `admin section "<label>" names "<name>", which is not an editable field`.
- An area name that is no area: `admin section "<label>" names "<name>", which is not an area`.
- A field or an area in two sections: `"<name>" is in more than one admin section`, or `area "<name>" is in more than one admin section`.
- A field or an area in no section: `"<name>" sit in no admin section; place each in one`, naming each of them.
- A list's section with `edit`: `admin section [<index>] takes no "edit", as a list's document is edited whole`.
- A singleton's section with an unknown `edit`: `admin section [<index>]: "edit" needs "page" or "drawer"`.

[Singleton errors](./collections.md#singleton-errors) lists the other errors of a singleton's section.

## Nodes

A section's `fields` lists field names, and nodes that lay several fields out. A node's `type` is a member of the enum `LayoutNodeType`, exported from `@mostrajs/cms`. A node stores nothing, and each field keeps its column. Only `validationScope` on a node changes what a save checks.

```ts
// src/cms/config.ts, in a collection, with LayoutNodeType from "@mostrajs/cms"
admin: {
  sections: [
    {
      key: "page",
      label: "Page",
      fields: [
        "title",
        { type: LayoutNodeType.ROW, fields: ["slug", "published_on"] },
        {
          type: LayoutNodeType.TABS,
          tabs: [
            { label: "Content", fields: ["summary", "body"] },
            {
              label: "SEO",
              fields: [
                {
                  type: LayoutNodeType.GROUP,
                  label: "Search results",
                  fields: ["seo_title", "seo_description"],
                },
                {
                  type: LayoutNodeType.COLLAPSIBLE,
                  label: "Social",
                  initCollapsed: true,
                  fields: ["og_image"],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
},
```

| Node | Keys | What the Admin shows |
|---|---|---|
| `LayoutNodeType.ROW` | `fields`, two field names or more | The fields side by side, each at least 200px wide, so a narrow column stacks them. |
| `LayoutNodeType.GROUP` | `label`, `description`, `validationScope`, `fields` | The fields in a bordered box under the label. |
| `LayoutNodeType.COLLAPSIBLE` | `label`, `description`, `initCollapsed`, `validationScope`, `fields` | The fields in a box under a header that opens and closes it. It opens with the form unless `initCollapsed` is `true`. |
| `LayoutNodeType.TABS` | `tabs`, two tabs or more, each `{ label, description, validationScope, fields }` | One tab at a time, the first one open. |
| `LayoutNodeType.COMPONENT` | `component`, `fields`, `label`, `description` | Your own component, as [Field components](./field-components.md) explains. |

`description` is optional wherever a node takes it. Every `label` and `description` is a `ConfigText`, a text or a translation, as [Translations](./translations.md) explains.

`validationScope: true` on a tab, a collapsible, or a group checks that part apart from the rest of the section. A save can then leave the part empty. [Optional parts](./validation.md#optional-parts) explains when its required fields must be filled and what the form shows.

- **Errors out of sight.** A closed collapsible and a tab that is not open show how many errors their fields hold.
- **Values out of sight.** A closed collapsible and a hidden tab keep what the editor entered in them. A save sends it with the other changes.

### Node nesting

| Container | Takes |
|---|---|
| A section | Field names, and every node |
| A tab | Field names, `group`, `row`, `collapsible`, and `component` |
| A `collapsible` | Field names, `group`, `row`, and `component` |
| A `group` | Field names, `row`, and `component` |
| A `row`, or a `component` | Field names only |

So `tabs` stand only directly in a section, and nesting goes one way: tabs, then a collapsible, then a group, then a row.

### Node errors

Each message starts with the section, as in [Section errors](#section-errors).

- A node where it may not sit: `<node> cannot sit in a <container>`, such as `tabs cannot sit in a group`.
- `tabs` with fewer than two tabs: `tabs need at least two tabs`.
- A tab with no fields: `a tab "<label>" lists no fields`.
- A group or a collapsible with no fields: `a group "<label>" lists no fields`, or `a collapsible "<label>" lists no fields`.
- A row with fewer than two fields: `a row needs at least two fields`.

The errors of a `component` node are in [Field components](./field-components.md#component-node-errors).
