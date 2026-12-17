# Blocks in Rich Text

**Date:** 2026-11-29
**Status:** review
**Task:** MOS-32
**Area:** cross-cutting
**Related:** [main-spec](./2026-11-04-main-spec.md), [sub-rich-text](./ended/2026-11-17-sub-rich-text.md),
[sub-storefront-rendering](./ended/2026-11-29-sub-storefront-rendering.md)

## TLDR

An editor inserts a block with fields between the paragraphs of a rich text field, such as a product card
in an article. The block is defined in a `BlocksFeature` on the field, with no model, and its values live
in the document's JSON. The server checks its fields as a block's, and a storefront draws it with the
host's component for its slug, through the renderers of
[sub-storefront-rendering](./ended/2026-11-29-sub-storefront-rendering.md).

The design below records what is decided and what the review of 2026-11-29 found the design must settle;
the contracts, phases and steps are written when this sub-spec is next.

## Decisions

- **Blocks, not a generic custom node (user, 2026-11-29).** A host's own content inside rich text is a
  block of the editor, as Payload's `BlocksFeature` does; a block reuses the plugin's field configs,
  checks and Admin field components, where a generic `custom` node would need its own.
- **A rich text block is defined in its feature (user, 2026-11-29)**,
  `BlocksFeature({ blocks: [{ slug, labels, fields }] })`, with no model, independent of the blocks of
  areas, as its values live in the document's JSON - Payload's shape.
- **Plain fields first (user, 2026-11-29):** `text`, `textarea`, `number`, `boolean`, `select`, `url`,
  `slug` and `combobox`. `media` and `relationship` come later, as a read must resolve them inside the
  document's JSON.
- **Between paragraphs (user, 2026-11-29).** A block inside a sentence, Payload's `inlineBlocks`, comes
  later and joins the format by addition.
- **A sub-spec of its own (user, 2026-11-29).** It changes the format, the server's checks, the Admin's
  editor and the renderers, with a rollback of its own, while the renderers ship without it.

## Problem

Rich text cannot hold a host's own content: `validateRichText` refuses every node outside the built-in
features (sub-rich-text, "Proposed Solution", "Features"), so a product card or a call to action inside an
article needs an area of its own and breaks the text in two.

## What the Design Must Settle

- **The node:** `{ type: "block", blockType: "<slug>", fields: { ... } }`, a child of `root`, added to the
  format by `BlocksFeature` and to the render table in the same change (sub-storefront-rendering,
  Decisions).
- **Where the checks run.** The shape - `blockType` known to the field's feature, `fields` an object - in
  `validateRichText` in `./shared`, so the Admin runs it too. The fields' values with their schemas on the
  server, in `src/lib/document/`: the schemas and the field configs live in
  `src/lib/document/schema/build-document-schema.ts` and `src/lib/config/types/field.ts`, which `./shared`
  may not import (`eslint.config.ts`, `SHARED_BOUNDARY`).
- **Where `BlocksFeature` lives.** A feature's factory sits in `src/shared/rich-text/features/`, but a
  block's `fields` are field configs of `src/lib/config/types/field.ts`; the design places the factory and its
  types without breaking the boundary.
- **Rollback.** An Admin without `BlocksFeature` on a field cannot load a document holding a block, as
  Lexical refuses an unregistered node; removing the feature needs the blocks removed first, and the
  design says how a host finds them.
- **Rendering.** `kind: "block"` in the render tree; `components.blocks` looked up by own property only
  (`Object.hasOwn`), as `blockType` is stored data; a block without a component renders nothing and is
  reported; a block's `url` field passes the renderer's link safety floor before a host's component gets
  it.
- **Translations.** A rich text column is translated whole (D3), blocks included; the design checks the
  translation screen with a block in the document.

## Dependencies

- [sub-storefront-rendering](./ended/2026-11-29-sub-storefront-rendering.md) 1b and 1c: the render tree and the
  React adapter the blocks render through.
- `sub-rich-text` 1a-1d (done): the editor, features and `validateRichText`.

## Phasing

- **1a - The format and the server.** `BlocksFeature`, the `block` node, the shape check in
  `validateRichText`, the fields' check on the server.
- **1b - The editor.** Inserting a block and editing its fields in the Admin.
- **1c - Rendering.** `kind: "block"` in the core, `components.blocks` in HTML and React; a release.

## Short Tracker

- `pending` - the design of 1a. Its prerequisite, sub-storefront-rendering 1c, is released in 0.1.3.
