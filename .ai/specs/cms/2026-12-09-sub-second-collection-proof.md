# Proof with a Second Collection

**Date:** 2026-12-09
**Status:** draft
**Task:** MOS-48
**Area:** backend
**Related:** [main-spec](./2026-11-04-main-spec.md), D1 and D24

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-09-sub-second-collection-proof.md`

## TLDR

The proof that the plugin names no collection: a temporary second collection added and removed with no
change to the plugin. With it come the store tests that wait for a second collection: a collection with
`store: false`, and a collection without a slug.

This is the rest of sub-phase 1i of the closed
[sub-collections-and-documents](./ended/2026-11-04-sub-collections-and-documents.md), taken over on
2026-12-09. The README part of 1i is done: the docs cover drafts, history, restore and discard
(`packages/cms/docs/drafts.md`) and a project's middleware on `/store/cms/*`
(`packages/cms/docs/store-api.md`).

## Current State and Evidence

- `packages/cms/integration-tests/http/cms/store-cms-documents.spec.ts`: its header says the tests of
  `store: false` and of a collection without a slug wait for the second collection of 1i.
- `packages/cms/integration-tests/modules/test-content/`: the test module, with its `Test*` models.

## Target Behavior

- A temporary second collection works end to end with no change to the plugin, and a search of `src`
  finds no collection name.
- The store routes' HTTP tests cover a collection with `store: false` and a collection without a slug.

## Short Tracker

- `pending` - write the phases and steps when this sub-spec is next.
