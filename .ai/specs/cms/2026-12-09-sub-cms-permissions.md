# CMS Permissions

**Date:** 2026-12-09
**Status:** draft
**Task:** MOS-27
**Area:** backend | admin
**Related:** [main-spec](./2026-11-04-main-spec.md), D12 and D15

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-09-sub-cms-permissions.md`

## TLDR

Policies for who may read, create, update, delete and publish the documents of each collection. Until
this sub-spec ships, every CMS Admin route is open to every authenticated admin.

The decisions were D12 and D15 of the main spec. Their full text moved here on 2026-12-09, as a
skeleton. The design is written once the questions below are answered.

## Open Questions

- Q1. D15 tied permissions to a move from Medusa 2.21 to 2.22.x. The plugin has been on Medusa 2.22.7
  since 2026-11-16 (`packages/cms/package.json`), so that premise no longer holds. Do the CMS's routes
  use `authorize` from `@medusajs/framework/http`, as the media plugin plans to (its main spec, M8)?
- Q2. D15 records that Medusa 2.22.0 boots only with a `MEDUSA_LICENSE_KEY` covering `rbac`. Does that
  still hold in 2.22.7, and does it apply when a host does not install the RBAC Module?

## Problem

Any authenticated admin can edit, publish and delete content (D12). The main spec rates this risk
high.

## Target Behavior

These come from D12 and D15, as decided on 2026-11-04 (user) and recorded with the move to Medusa 2.21.

- **D12. Permissions are deferred.** No RBAC policies in the first versions: every CMS Admin route is
  open to every authenticated admin. The intended shape is one resource per collection, `cms_<slug>`,
  with `read`, `create`, `update`, `delete` and `publish`. Each collection has its own path prefix, so
  policies can be added without a contract change.
- **D15. The first versions run on Medusa 2.21.** What 2.22.x adds for the CMS is permission tooling:
  route `permissions` (`@medusajs/admin-sdk` `config/types.ts:72-86`), the dashboard permission hooks,
  and `authorize`. None of them is in 2.21.2, so moving the peer range is weighed here. 2.22.0 also
  requires Node 22.22+ and boots only with a `MEDUSA_LICENSE_KEY` covering `rbac`.

## Dependencies

- The Admin routes of each collection under their own path prefix (D11), already in place.

## Short Tracker

- `pending` - answer Q1 and Q2, then write the design and the phases.
