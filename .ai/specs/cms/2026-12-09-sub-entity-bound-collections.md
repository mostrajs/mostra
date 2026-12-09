# Collections Bound to a Medusa Record

**Date:** 2026-12-09
**Status:** draft
**Task:** MOS-19
**Area:** backend | admin
**Related:** [main-spec](./2026-11-04-main-spec.md), D35, D9, D10 and D20

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-09-sub-entity-bound-collections.md`

## TLDR

Some content belongs to one commerce record and has no address of its own: a product page's sections, a
category's banner and text. A collection bound to a Medusa entity holds one document per record, found
by the record's id. The plugin keeps the pair one to one. The editor creates the document from the
record's page in the Admin and never picks the record.

The decision was D35 of the main spec (user, 2026-11-16). Its full text moved here on 2026-12-09, as a
skeleton. The design is written once the questions below are answered.

## Open Questions

- Q1. When is a document created? Proposed default: when the editor first opens it from the record, so
  an import of thousands of products writes nothing. Or at the record's creation, as an option.
- Q2. Does a deleted record delete its document, or keep it?
- Q3. Which entities come first: products alone, or product categories and product collections with
  them?
- Q4. How does the collection's list name a document, which has no title field of its own?
- Q5. What is the config key called? `boundTo: { entity, field }` is the working name.

## Problem

A product page's sections, or a category's banner and text, belong to one commerce record and have no
address of their own: the record's handle is their address. A CMS collection today finds a document by
its id or its slug, and knows nothing of the record it belongs to.

## Target Behavior

These come from D35, as decided on 2026-11-16 (user).

- **The collection names the entity** and the column that holds its id. The entities are Medusa's own:
  product, product category, product collection. The plugin names no project model.
- **No slug.** The document is found by the record's id. The storefront reads the record from Medusa by
  its handle, then the document by that id. A slug is a field the collection may leave out: only
  `mostra_status`, `mostra_published_at`, `mostra_created_by` and `mostra_updated_by` are required (D7).
- **One to one.** The id column is unique in the database, and the Admin offers no picker for it. The
  editor never chooses the record.
- **Created from the record.** A widget on the record's page in the Admin creates the document, with
  the id set, and opens it. The collection's own list offers no create. In the document's form the id
  shows read-only, with the record's name and a link to it.
- **The record's lifecycle.** A deleted record takes its document with it, through a subscriber and the
  CMS's own delete workflow. Q2 may change this.
- **Store read.** By the record's id, one document with its areas (D10, D20). The record itself stays
  Medusa's, an id only (D9).
- **Many records at once.** A product listing reads the documents of its products in one request, as
  Medusa's own list routes do (`GET /store/product-variants?product_id[]=...`).
  - The collection's store list takes `id` and the record's column (`product_id`) as filters of one
    value or a list. The record's column needs no `filterable`.
  - It answers `{ documents, count, limit, offset }`, with `fields`, `order`, `limit` and `offset` as D20
    has them, an area such as `*teaser` included (D10).
  - It runs one query, `product_id IN (...)` on its unique index, published documents only.
  - There is no separate batch route, and one `fields` serves a listing and a product page alike (user,
    2026-11-16).

## Dependencies

- The store reads of the closed
  [sub-collections-and-documents](./ended/2026-11-04-sub-collections-and-documents.md): 1h, and 2b for the read
  by the record's id. Both are done.
- The Admin's widget zones of the closed
  [sub-admin-building-blocks](./ended/2026-11-22-sub-admin-building-blocks.md) (D41).

## Short Tracker

- `pending` - answer Q1 to Q5, then write the design and the phases.
