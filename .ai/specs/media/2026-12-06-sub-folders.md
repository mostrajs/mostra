# Folders

**Date:** 2026-12-06
**Status:** review
**Task:** MOS-46
**Area:** backend | admin
**Related:** [main-spec](./2026-12-06-main-spec.md) (M2, M7),
[sub-asset-library](./2026-12-06-sub-asset-library.md),
[cms main spec](../cms/2026-11-04-main-spec.md) (D29, D31)

> Folder: `.ai/specs/media/`
> Filename: `2026-12-06-sub-folders.md`

## TLDR

Editors sort their files into folders. A folder is a row with a name and a parent, and an asset sits in
one folder or in none. Folders exist in the database only, so moving a file never changes its address.
Folders nest without a limit, and only an empty one can be deleted. The **Assets** screen, the asset
picker and the CMS's picker all browse them.

## Problem

The library is one long list, sorted by date. An editor finds a file only when they know its name. Images
that belong together, such as those of one campaign, cannot be seen together.

## Current State and Evidence

- [sub-asset-library](./2026-12-06-sub-asset-library.md) - a flat list with search and filters.
- `packages/cms/src/lib/media-provider/types/media-list.ts` - the CMS asks a provider for a page by `q` and
  `mime_type`. It knows no folders.
- `packages/cms/src/admin/components/media/types/media-source.ts` - the toolkit's picker takes the same
  query.
- The first host's `apps/backend/src/modules/navigation/lib/item-validation.ts` - refuses to move an item
  under itself or its descendants. The same rule applies here.
- `node_modules/@medusajs/core-flows/dist/locking/steps/` - `acquireLockStep` and `releaseLockStep`.

How established CMSs do it, read from source on 2026-12-06:

| | [Payload](https://github.com/payloadcms/payload) 4.0.0-beta.12 | [Strapi](https://github.com/strapi/strapi) |
|---|---|---|
| Model | A folder is a document with a parent. A file has one folder | A folder has a parent and a stored path |
| Path | Computed at read time, nothing stored | Stored on folders and files |
| Depth | No limit | Not checked here |
| Deleting a folder | Deletes its subfolders. Its files stay and lose their folder | Deletes its subfolders and their files |
| Moving a folder into its own subfolder | Refused | Not checked here |
| Search on the list | The open folder only | Not checked here |
| Picker of a file | Shows no folders | Not checked here |

Payload's facts come from `packages/payload/src/hierarchy/` and `packages/ui/src/views/List/`. Strapi's
come from `packages/core/upload/server/src/services/folder.ts`.

## Decisions

Proposed in the conversation of 2026-12-06. The user then asked for folders in this spec:

- **A folder is a row, not a text on the file.** A text such as `campaigns/2026` allows no empty folder,
  and renaming it changes every file.
- **One folder per asset,** as in Payload.
- **The path is computed, not stored.** Renaming or moving a folder writes one row.
- **No limit on depth.** Only a loop is refused.
- **Only an empty folder can be deleted.** Payload scatters the files of a deleted folder into the root,
  and Strapi deletes them. Both surprise an editor whose pages use those files.
- **Search covers the whole library,** and each result shows its folder.
- **The picker browses folders,** because that is where an editor looks for an image.
- **Imported assets stay outside folders** (M7). Their source already orders them.

## Target Behavior

- The screen opens at the top level, with its folders first and then the files in no folder.
- An editor opens a folder, and goes back through the path above the list.
- An editor creates, renames, moves and deletes folders.
- A file uploaded in an open folder lands in that folder.
- An editor selects several files and folders and moves them together.
- Searching looks in every folder. Clearing the search returns to the open folder.
- The address of the page holds the open folder, so a link to it can be shared.

## Proposed Solution

A third table, `mostra_media_folder`, and a nullable `folder_id` on the asset. The Admin reads the whole
tree of folders in one request. From it, the Admin draws the folders of a level, the path, the choice of a
target and the folder of each search result. The server reads the same tree to refuse a loop.

Workflows that change the tree, and the move of assets, run under one lock. Two editors cannot build a
loop together, and a folder cannot be deleted while a file moves into it. The lock's key is
`mostra_media_folders`. A workflow waits up to 5 seconds for it, and it expires after 30 seconds, as a
lock without a `ttl` never does.

### Alternatives Considered

- **A stored path, as Strapi:** finds every file below a folder in one query, which no screen needs. Each
  rename or move would write the whole branch.
- **One level per request, as Payload:** fits thousands of folders. A library has tens or hundreds, and
  the path and the target would each need requests of their own.
- **Tags instead of folders:** a file can have several, but tags give no place to open. They can follow
  beside folders.
- **Folders for CMS documents too, as Payload 4:** nothing asks for it. A folder here holds assets only.

## Data Model and Persistence

`mostra_media_folder`, id prefix `mmfold`:

| Column | Type | Notes |
|---|---|---|
| `name` | text | Trimmed, 1 to 100 characters |
| `parent_id` | nullable | The folder it sits in, or none at the top level |

- A name is unique among the live folders of one parent. Postgres treats two `NULL`s as different, so a
  second index covers the top level: unique on `name` where `parent_id IS NULL AND deleted_at IS NULL`.
- `mostra_media_asset` gets a nullable `folder_id` with an index. Existing assets have none and show at
  the top level.
- The user generates the migration. It only adds, so it needs no backfill.

## Contracts

### Admin routes

| Route | Operation | Body or query | Answer |
|---|---|---|---|
| `GET /admin/media/folders` | `read` | none | `{ folders, count }`, every folder as `{ id, name, parent_id }`, by name |
| `POST /admin/media/folders` | `create` | `{ name, parent_id? }` | `{ folder }` |
| `POST /admin/media/folders/:id` | `update` | `{ name }` | `{ folder }` |
| `DELETE /admin/media/folders/:id` | `delete` | none | `{ id, object: "media_folder", deleted: true }` |
| `POST /admin/media/move` | `update` | `{ asset_ids?, folder_ids?, folder_id }` | `{ asset_ids, folder_ids, folder_id }` |

- The folders share the resource `media_asset`, so a host with RBAC creates no further policies.
- `GET /admin/media/folders` has no pages, unlike other lists, because the Admin needs the whole tree.
- `folder_id: null` in a move means the top level. A move takes at most 100 ids, and moves all or nothing.
- `GET /admin/media/assets` gets `folder_id`: an id for one folder, `null` for the top level. Without it,
  the list covers every folder. It never includes subfolders.
- `POST /admin/media/assets` gets an optional `folder_id`.
- An asset in an answer carries `folder_id`.

These changes only add to the contract of `0.1.0`.

### Errors

| Case | Status |
|---|---|
| A name that the parent already holds | `422`, Medusa's `DUPLICATE_ERROR`. A `CONFLICT` would lose the message |
| A parent or target that does not exist | `404` |
| A folder moved into itself or below itself | `400` |
| A folder deleted while it holds a folder or a file | `400`, with the numbers of both |
| An imported asset moved | `400` |

### Events

A moved asset emits `media.asset.updated`. Folders emit nothing, because nothing outside the library reads
them.

### The CMS

The media provider gets two optional additions, so a provider without folders works as today:

- `MediaListQuery.folder_id?: string | null`, with the meaning above.
- `listFolders?(): Promise<{ id: string; name: string; parent_id: string | null }[]>`.

The CMS adds `GET /admin/cms/media/folders`, and `folders: boolean` to `media_provider` in
`GET /admin/cms/collections`. The toolkit's `MediaSource` gets an optional hook that reads the folders, and
the library modal shows them when it is there. A file uploaded from a CMS form lands at the top level.

## UI/UX

- **The list** - folders are rows above the files, on the first page only. A click opens a folder.
- **The path** - **Assets**, then each folder down to the open one, all links but the last.
- **Create and rename** - a small modal with one field. A taken name shows its error at the field.
- **Move** - a modal with the tree, which opens at the current folder. A folder that is being moved, and
  everything below it, cannot be chosen. The modal can create a folder.
- **Selection** - the checkboxes of `DataTable`, with **Move** as their command. An imported asset has no
  checkbox.
- **Delete** - disabled for a folder that the Admin knows to be full. Otherwise the server answers.
- **Filters** - a filter narrows the open folder. With a search, it narrows the whole library.

## Performance and Cache

- The tree is one query of three columns. It is meant for hundreds of folders. A library that reaches
  thousands would need one level per request, which can be added as a query parameter.
- The list of a folder uses the index on `folder_id`.
- Nothing is cached on the server. The Admin reads the tree again after each change to it.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| Two editors move two folders into each other at once | The lock runs one after the other, and the second is refused | Workflow test |
| An editor deletes a folder while another moves a file into it | One of the two is refused | Workflow test |
| A file is uploaded into a folder deleted a moment earlier | `404`, and no file is stored | HTTP test |
| A folder is deleted between that check and the new row | The asset points at a deleted folder. Search finds it, and the Admin shows it without a folder, so it can be moved | Unit test of the path |
| The page's address names a deleted folder | The screen shows the top level and a message | Admin check |
| A move holds one id that does not exist | `404`, and nothing moves | HTTP test |
| A moved file is used by a page | The page is unchanged, as the file keeps its address | HTTP test |
| An import updates an asset | Its `folder_id` does not change | Workflow test |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A host with many imported files sees them all at the top level | medium | usability | The filter on origin narrows the list to uploads | The editor sets the filter. A default can follow |
| The change in `packages/cms` is released after media | low | release | Both additions are optional, so either package works with an older version of the other | The CMS's picker shows no folders until both are updated |
| The lock's holder stops before it releases the lock | low | Admin | The lock expires after 30 seconds | Changes to folders fail until it does |

**Rollout:** Phases 1 and 2 are a minor version of media after `0.1.0`. Phase 3 is a minor version of the
CMS and of media.

**Rollback:** a host goes back to the version before. The table and the column stay unused, and every file
shows in the one list again.

## Dependencies

- Phases 1 and 2 of [sub-asset-library](./2026-12-06-sub-asset-library.md).
- For Phase 3: `sub-form-toolkit`, `sub-asset-picker` and `sub-cms-provider`.

## Acceptance Criteria

- [ ] An editor builds `Campaigns / 2026 / Autumn`, uploads into it, and finds the file there.
- [ ] Renaming `Campaigns` writes one row, and every path shows the new name.
- [ ] A moved file keeps its `url` and its `file_id`.
- [ ] A folder that holds anything cannot be deleted, through the Admin or the API.
- [ ] No order of moves builds a loop.
- [ ] A search from any folder finds a file in another one and shows its path.
- [ ] The CMS's picker browses the folders, and still works with a provider that has none.

## Phasing

### Phase 1 - Folders through the API

**Goal:** folders can be created, renamed, moved and deleted, and assets sit in them.

**Prerequisites:** Phase 1 of sub-asset-library.

**Exit gate:** the gate passes, and the user's run of the HTTP tests passes.

- **1a** - the table, and creating, renaming and listing folders.
- **1b** - assets in folders: upload, the list's `folder_id`, and deleting an empty folder.
- **1c** - moving folders and assets.

### Phase 2 - Folders on the Assets screen

**Goal:** an editor does all of it in the Admin.

**Prerequisites:** Phase 1, and Phase 2 of sub-asset-library.

**Exit gate:** the user builds a tree, fills it, moves a branch and searches, in a linked host.

- **2a** - browsing: folders in the list, the path and the address.
- **2b** - creating, renaming, deleting, and uploading into the open folder.
- **2c** - selecting and moving.

### Phase 3 - Folders in the pickers

**Goal:** the asset picker and the CMS's picker browse folders.

**Prerequisites:** Phase 1 and the three sub-specs above.

**Exit gate:** the user picks an image from a folder in a CMS document and in a host's own form.

## Implementation Plan

The steps of 1b and later are written when each is next.

### Phase 1a

1. **P1a.1 - The table**
   - **Outcome:** the model of a folder, and `folder_id` on the asset.
   - **Areas:** `packages/media/src/modules/media/models/`, `service.ts`.
   - **Changes:** the columns and indexes of "Data Model and Persistence". Stop there and ask the user to
     generate the migration.
   - **Verification:** after the migration, a module test creates two folders of one name. The database refuses
     it in one parent and at the top level, and allows it in two parents.

2. **P1a.2 - The tree's rules**
   - **Outcome:** pure functions that compute a folder's path and find a loop.
   - **Areas:** `packages/media/src/lib/folders/`, which the Admin imports too, so the files import
     nothing from Node.
   - **Changes:** `getFolderPath` and `isFolderWithin`. A missing parent ends the path.
   - **Verification:** unit tests with a nested tree, a missing parent and a loop in the data.

3. **P1a.3 - Create, rename and list**
   - **Outcome:** the first three folder routes.
   - **Areas:** `packages/media/src/workflows/media/` (`create-media-folder`, `update-media-folder`,
     `list-media-folders`), `packages/media/src/api/admin/media/folders/`.
   - **Changes:** the routes, their validators and `authorize`. A taken name becomes `422`.
   - **Verification:** step tests, and HTTP tests of each route with its errors.

## Short Tracker

- `pending` - the user's review of this spec.
- `pending` - Phase 1a / P1a.1, after `0.1.0`.
