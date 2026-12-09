# Asset Library

**Date:** 2026-12-06
**Status:** review
**Task:** MOS-42
**Area:** backend | admin
**Related:** [main-spec](./2026-12-06-main-spec.md) (M1, M2, M6 to M8)

> Folder: `.ai/specs/media/`
> Filename: `2026-12-06-sub-asset-library.md`

## TLDR

This sub-spec creates `packages/media/` and takes the first host's asset library into it. It holds the
module with its two tables, the workflows, the Admin routes and the **Assets** screen. A host's import
writes through a workflow of its own. At its end, an editor uploads, finds and deletes
files in any Medusa project that installs the plugin. An image keeps its original only until
[sub-image-providers](./2026-12-06-sub-image-providers.md).

## Problem

Medusa's File Module stores a file and returns its key and URL. It keeps no name, type or size, and it
finds a file by its key only. An editor cannot browse what was uploaded. The first host solved this with
a module of its own, which no other project can install.

## Current State and Evidence

Paths are in the first host's `apps/backend/src/` unless they start with `packages/` or `node_modules/`.

- `modules/asset/models/asset.ts` - one row per file: `type`, `file_id`, `url`, `filename`, `mime_type`,
  `size`, the five `source` columns and `metadata`. Unique among live rows on `file_id` and on
  `(source, external_id)`.
- `modules/asset/models/asset-format.ts` - one row per stored width, unique on `(asset_id, name, format)`.
- `workflows/asset/workflows/upload-asset.ts` - renders the widths before the upload, then stores every
  file at once. A provider that needs the URL of the original cannot work in this order.
- `workflows/asset/workflows/delete-asset.ts` - removes links, then the row, then the files, because a
  deleted file cannot be restored. `validateAssetDeletionStep` refuses an imported asset.
- `workflows/asset/steps/register-asset.ts` - the write path of imports. It looks a row up by
  `(source, external_id)` and creates, skips or repoints it. One step reads, decides and writes.
- `api/admin/assets/middlewares.ts` - `multer` with a fixed limit of 25 MB, the list filters, and a fixed
  list of links behind `used_by`.
- `admin/assets/asset-list/asset-list.tsx` - the dashboard's `DataTable` with search, filters and pages in
  the URL.
- `packages/cms/src/api/admin/cms/media/middlewares.ts` - reads one file with a limit that comes from the
  config, and turns the errors of `multer` into `INVALID_DATA`.
- `node_modules/@medusajs/framework/dist/http/middlewares/authorize.js` - allows every request when the
  RBAC Module is not installed.
- `packages/cms/medusa-config.ts`, `packages/cms/integration-tests/` - the test app a plugin runs its
  integration tests on.

## Target Behavior

- A host adds `@mostrajs/media` to its plugins, runs its migrations, and finds **Assets** in the Admin.
- An editor uploads one file or several. Each file becomes one asset.
- An editor searches by file name, and filters by type, origin and file type.
- A row shows what uses the file, when the host names its links.
- An editor deletes a file they uploaded, after a prompt that names what uses it. An imported file has no
  delete action, and the server refuses to delete it.
- A host's import registers a file once, however often it runs.

## Proposed Solution

The module holds the tables and the checked options. Workflows hold every rule, and routes only start
them. The names follow M2, and the file layout follows `codee-medusa-backend-conventions`.

The upload changes its order against the first host: the original is stored first, then the row, then the
widths. An image provider that works by URL needs the address of the original.

### Alternatives Considered

- **The first host's names:** its rows and links would stay in place, but its module would replace the
  plugin's until it is removed. A table named `asset` is also likely to exist in other projects. The user
  chose names with a prefix (M2).
- **Links to products in the plugin:** every host would get link tables it may not use. Links stay in the
  host (M6).
- **`/admin/uploads` and a second request that registers the file:** a failure between the two leaves a
  file that no row knows. One workflow removes the file when the row fails.
- **Presigned uploads from the browser:** they avoid the server's memory, but not every file provider
  supports them. They can follow without a change to the tables.

## Data Model and Persistence

`mostra_media_asset`, id prefix `mmasset`:

| Column | Type | Notes |
|---|---|---|
| `type` | `image` or `document` | What the file is used as |
| `file_id` | text | The File Module's key, unique among live rows |
| `url` | text | The address the File Module returned |
| `filename`, `mime_type` | text | As uploaded |
| `size` | number | In bytes |
| `width`, `height` | number, nullable | In pixels. Set with the image's widths |
| `source`, `external_id` | text, nullable | The import's name and its id of the file, unique together among live rows |
| `source_field`, `source_url` | text, nullable | Where in the source the file came from |
| `source_updated_at` | date, nullable | When the file last changed in the source |
| `metadata` | JSON, nullable | The host's own data |

`mostra_media_format`, id prefix `mmfmt`, deleted with its asset:

| Column | Type | Notes |
|---|---|---|
| `name` | text | The name of the width, such as `small` |
| `width`, `height` | number | The pixels delivered |
| `format` | text | `webp`, or `auto` when the service picks it |
| `url` | text | Where the width is served |
| `file_id` | text, nullable | Set when the plugin stored the file, unique among live rows |
| `mime_type`, `size` | nullable | Unknown for a width served by an outside service |

It is unique on `(asset_id, name, format)` among live rows. This sub-spec creates the table, and
[sub-image-providers](./2026-12-06-sub-image-providers.md) fills it.

The user generates the migration with `yarn test:db:generate`. No data moves.

## Contracts

### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `maxFileSize` | number, in bytes | 25 MB | The largest file an upload may have |
| `mimeTypes` | `string[]`, exact or `type/*` | any type | The types an upload may have |
| `usedBy` | `{ link: string, title: string }[]` | `[]` | The links that use an asset: the alias of the link on the asset, and the field that names the linked record |

The module checks the options when Medusa starts, and refuses an unknown key or a wrong value. Medusa
resolves `usedBy` at the first read, so a wrong alias fails that read with its name.

### Admin routes

| Route | Operation | Answer |
|---|---|---|
| `GET /admin/media/assets` | `read` | `{ assets, count, limit, offset }` |
| `GET /admin/media/assets/:id` | `read` | `{ asset }` |
| `POST /admin/media/assets` | `create` | `{ asset }`, from a multipart body with one `file` and an optional `type` |
| `DELETE /admin/media/assets/:id` | `delete` | `{ id, object: "media_asset", deleted: true }` |
| `GET /admin/media/settings` | `read` | `{ max_file_size, mime_types }`, for the upload form |

- The list takes `q`, `type`, `origin` (`manual` or `imported`), `mime_type`, `limit` (20 by default, 100
  at most), `offset` and `order` (`-created_at` by default).
- `mime_type` takes exact types and `type/*`, once or several times, because the CMS's picker sends both.
- An asset in an answer carries `formats` and `used_by`, a list of `{ link, id, title }`.
- Without a `type`, an `image/*` file is an `image` and any other file a `document`.
- Every route is guarded with `authorize({ resource: "media_asset", operation })` (M8).

### Workflows

Exported from `@mostrajs/media/workflows`:

| Workflow | What it does |
|---|---|
| `uploadMediaAssetWorkflow` | Stores one file and creates its asset |
| `listMediaAssetsWorkflow` | Reads assets by filters, fields and page |
| `deleteMediaAssetWorkflow` | Deletes an uploaded asset, its links, its widths and its files |
| `registerMediaAssetWorkflow` | Creates, updates or skips an imported asset |

`registerMediaAssetWorkflow` takes a file the host already stored through the File Module, with `source`
and `external_id`. It answers `{ asset, action }`:

- **`created`** - no live asset has this `source` and `external_id`.
- **`updated`** - `source_updated_at` is newer than the stored one. The asset points at the new file, and
  the workflow deletes the old one last.
- **`skipped`** - the stored asset is as new. The workflow deletes the file it was given.

The workflow never deletes a file that the asset points at, also when an import hands over the same
`file_id` again.

Its steps read, decide and write apart, unlike the first host's one step.

### Events

`media.asset.created`, `media.asset.updated` and `media.asset.deleted`, each with `{ id }`. A skipped
import emits nothing.

## UI/UX

The **Assets** screen is the dashboard's `DataTable`:

- **Columns** - preview, file name, type, file type, size, where the file is used, source and upload date.
  The columns on an import's field and external id are hidden until the editor turns them on.
- **Upload** - a modal with a drop zone for several files. Each file is one request and shows its own
  result, so one refused file does not stop the others. The modal says that every file is public.
- **Delete** - a prompt that names what uses the file.
- **Permissions** - an action the user may not take is not shown, through `usePermissions`.

The texts are in English and Polish, in the namespace `mostra-media`.

## Performance and Cache

- The list reads one page with its formats and links. One asset can have hundreds of links, so the table
  shows the first names and the rest in a tooltip, as in the first host.
- A host with an import can hold thousands of assets. The search is an `ILIKE` on the file name, as in the
  first host. An index for it waits until a host measures a need.
- Nothing is cached. An editor sees an upload or a delete at once.
- A file passes through the server's memory, and as base64 through the workflow, as in Medusa's own
  upload route. `maxFileSize` limits it, and the screen sends one file per request.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| The file is stored and the row fails | The workflow deletes the file | Integration test with a failing step |
| The file is larger than `maxFileSize` | `400` with the limit in the message, and nothing is stored | Integration test |
| The file's type is not in `mimeTypes` | `400` with the type in the message, and nothing is stored | Integration test |
| Deleting an imported asset | `400`, and nothing changes | Integration test |
| Deleting a file fails at the file provider | The row and its links come back. Files already deleted stay deleted, and deleting again finishes | Workflow test |
| An import hands over the `file_id` the asset already has | `skipped`, and the file stays | Integration test |
| Two imports create the same asset at once | One row. The second import answers `skipped` and removes its file | Integration test |
| A linked record was deleted | `used_by` leaves it out | Integration test |
| The host runs no RBAC Module | Every Admin user can use the routes | Integration test |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| Several large uploads at once exhaust the server's memory | medium | backend | `maxFileSize`, and the screen uploads one file at a time | Many editors at once |
| The process stops between storing a file and its row | low | storage cost | The steps are adjacent | A file with no row |
| The Admin uses a class that only the plugin uses | low | Admin | The rule in the root `AGENTS.md`, checked on an installed package | None once checked |

**Rollout:** nothing is published until `0.1.0` (main spec, "Implementation Order"). Until then, a host
tries the plugin through yalc.

**Rollback:** a host removes the plugin from its config. Its tables and files stay, and the files keep
their addresses.

## Dependencies

- The workspace of [sub-monorepo](../ended/repository/2026-12-06-sub-monorepo.md), merged into `develop`.
- Medusa 2.22.7, the version of `packages/cms`.
- No new production dependency. `multer` ships with `@medusajs/medusa`.

## Acceptance Criteria

- [ ] The gate at the root runs for `packages/media` with no change to the root's scripts.
- [ ] A host with only this plugin uploads, lists, filters and deletes a file in the Admin.
- [ ] A failed upload leaves neither a row nor a file.
- [ ] An import that runs twice with the same file creates one asset.
- [ ] `usedBy` shows a host's link on the screen and in the delete prompt.
- [ ] No file of the package names the first host or its PIM.

## Phasing

### Phase 1 - Files in the library, through the API

**Goal:** the package exists, and its routes upload, list and delete files.

**Prerequisites:** the workspace.

**Exit gate:** the gate passes, and the user's run of the HTTP tests passes.

- **1a** - the package and its tables.
- **1b** - upload, list and read.
- **1c** - delete and `used_by`.

### Phase 2 - The Assets screen

**Goal:** an editor does in the Admin what Phase 1 does through the API.

**Prerequisites:** Phase 1.

**Exit gate:** the user uploads, finds and deletes files in a host linked through yalc.

- **2a** - the list with search and filters.
- **2b** - upload and delete.

### Phase 3 - The import contract

**Goal:** a host's import registers files through the plugin.

**Prerequisites:** Phase 1.

**Exit gate:** the tests of the three actions and of two imports at once pass.

## Implementation Plan

The steps of 1b and later are written when each is next.

### Phase 1a

1. **P1a.1 - The package**
   - **Outcome:** `packages/media/` is a Medusa plugin that builds nothing yet and passes the gate.
   - **Areas:** `packages/media/package.json`, `tsconfig.json`, `tsconfig.typecheck.json`,
     `eslint.config.ts`, `jest.config.js`, `medusa-config.ts`, `integration-tests/setup.js`,
     `.prettierignore`, `LICENSE`, `README.md`, `AGENTS.md`.
   - **Changes:** take the files of `packages/cms/` without its Lexical, form and shared parts. Every
     peer is optional. The lint rule of M1 refuses `@mostrajs/cms` outside `src/cms/`. The root
     `AGENTS.md` lists the package. The user runs `yarn install`.
   - **Verification:** `yarn lint`, `yarn typecheck`, `yarn format:check` and `yarn test:unit` pass at the
     root.

2. **P1a.2 - The options**
   - **Outcome:** the option types, and a function that checks them.
   - **Areas:** `packages/media/src/lib/options/`, the package root `src/lib/index.ts`.
   - **Changes:** `MediaPluginOptions` with the three options above, their defaults, and
     `validateMediaOptions`, which names the wrong key.
   - **Verification:** unit tests for each default, an unknown key, and each wrong value.

3. **P1a.3 - The module**
   - **Outcome:** the module `mostra_media` with its two models and the checked options.
   - **Areas:** `packages/media/src/modules/media/` (`index.ts`, `service.ts`, `models/`), and
     `medusa-config.ts`, which registers it.
   - **Changes:** the models of "Data Model and Persistence". The service checks the options in its
     constructor and offers them to steps. Stop there and ask the user to generate the migration.
   - **Verification:** after the user's migration, a module test creates an asset with a format. The
     database refuses a second live row with the same `file_id`, or the same `(source, external_id)`.

## Short Tracker

- `pending` - the user's review of this spec.
- `pending` - Phase 1a / P1a.1: the package.
