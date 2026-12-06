# Ready-made Fields for Medusa Data

**Date:** 2026-12-05
**Status:** draft
**Area:** admin | backend
**Related:** [main-spec](./2026-11-04-main-spec.md) (D9, D18, D33),
[sub-relations](./2026-11-22-sub-relations.md) (its Q1 and Phase 2),
[sub-admin-extension-registry](./ended/2026-11-12-sub-admin-extension-registry.md),
[sub-admin-field-components](./ended/2026-11-13-sub-admin-field-components.md)

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-05-sub-medusa-fields.md`

## TLDR

The plugin ships options hooks and field components for the Medusa data most content points at, such as
products and categories. A host picks one in a field's config and writes no Admin code for it. A host
still registers its own hook with `defineOptionsHook`, or its own component with `defineFieldComponent`,
when the set lacks what it needs (user, 2026-12-05). Today every host writes these hooks itself.

## Open Questions

- Q1. **Which Medusa entities come first?** Candidates: product, product variant, product category,
  product collection, region, sales channel. Others a host may want: product tag, product type,
  customer group.
- Q2. **How does a field name a ready-made source?** Three shapes:
  - a new field type, `{ type: "medusa", entity: "product" }`, with its own `multiple` and `max`
  - a reserved hook name on the existing `combobox`, `options: { hook: "medusa:products" }`, which
    keeps `multiple`, `max`, search and pages as they are
  - a new source beside `hook` on the `combobox`, `options: { medusa: "product" }`

  The answer also decides whether a host's `defineOptionsHook("products", ...)` may replace a
  ready-made source, as a second registration of a name does today (`src/admin-extensions/registry.ts`).
- Q3. **Does the server check that the id names a live record?** Today a hook's value is checked as
  text only (D18, D33). With a source the server knows, a write could refuse a deleted product, as
  `sub-relations` refuses an id of a deleted document.
- Q4. **Which value is stored?** The id only, or also a handle for the entities that have one,
  as `docs/options.md` shows with a host's `product-handles` hook.
- Q5. **One sub-spec with the picker of `sub-relations`, or two?** The relation picker lists CMS
  documents through the plugin's documents route, and this one lists Medusa records through Medusa's
  Admin API. Both draw the same combobox. The answer to Q2 may also answer Q1 of `sub-relations`.

## Problem

The plugin ships no options hook (`docs/options.md`, "Options from a hook"). A host that wants a field of
products or categories writes and registers a hook for each. The first host has three:
`apps/backend/src/admin/cms/use-product-options.ts` and `use-category-options.ts` for Medusa data, and
`use-page-options.ts` for another CMS collection. The Medusa hooks differ only in the SDK method, the
fields they fetch, and the label. Every new host copies them.

## Current State and Evidence

- `src/admin-extensions/registry.ts` holds the hooks and components a host registers, one map per kind,
  by name, on `globalThis`. A second registration of a name replaces the first.
- `src/admin-extensions/types/options-hook.ts`: an `OptionsHook` takes the stored value and returns the
  options with the state of the fetch. The result of the dashboard's `useComboboxData` fits it as it is.
- `src/lib/config/types/field.ts`: a `combobox` takes `options: FieldOption[] | OptionsHookSource`, plus
  `multiple` and `max`. A `relationship` takes `relationTo`, a CMS collection's slug, and an optional
  `options: { hook }`.
- `src/lib/config/types/layout.ts`: a `component` layout node names a component registered with
  `defineFieldComponent` and the fields it edits.
- `@medusajs/dashboard` 2.22.7 exports `useComboboxData` from `dist/hooks.d.ts`, with search, pages and
  the label of the stored value. The plugin's Admin already imports from `@medusajs/dashboard`, such as
  `combobox-field.tsx`.
- In the first host, each of the two Medusa hooks is one `useComboboxData` call:
  `sdk.admin.product.list` with `fields: "id,title"`, and `sdk.admin.productCategory.list` with
  `fields: "id,name"`. Its config names `products` three times and `categories` once
  (`apps/backend/src/cms/config.ts`).
- D9: a commerce entity stays an id in the store API. Populating it would bypass the visibility Medusa's
  own store routes apply. A storefront fetches the record itself.
- D18: the CMS adds no options route and proxies nothing. A ready-made hook calls Medusa's Admin API from
  the browser, as a host's hook does, so it needs no route either.
- `docs/options.md` says "The plugin ships no hook". This decision changes that sentence, D18 and
  `docs/field-components.md` once the spec is approved.
- `mostra-docs`, `src/lib/features/constants/features.ts`: `medusa-fields` ("Ready-made fields for
  Medusa's data, such as products and categories") and `relationship-picker` ("Pick linked documents with
  no code of your own") are both `coming-soon`.

## Target Behavior

Draft, until the Open Questions are answered:

- A host names a ready-made source in a field's config and the Admin draws the field with search and
  pages, with no hook of the host's.
- The store API answers the stored id, as D9 decides.
- A host's own hook and component keep working as today.

## Dependencies

- Q5 decides how this spec and Phase 2 of `sub-relations` share the picker.
- The site: when the spec changes the scope of `medusa-fields` or `relationship-picker`, their titles in
  `mostra-docs` change with it.

## Short Tracker

- `pending` - the Open Questions, then the design, the phases and the steps.
