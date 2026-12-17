# Drafts and versions

This page explains how a collection publishes its documents: live, or with drafts and a history of versions. [Collections](./collections.md) covers the rest of a collection's config, and [Workflows](./workflows.md) the workflows behind each action.

A collection is live by default. A document is published when you create it, every change you save goes live at once, and no version is recorded. Set `drafts: true` to turn drafts and versions on, as content pages need:

```ts
{
  slug: "page",
  model: ContentPage,
  drafts: true,
  // ...
}
```

With drafts on:

- Saving a document keeps a draft and records a version.
- **Publish** makes the draft live.
- You restore an earlier version from the document's history.

> [!NOTE]
> A singleton and a collection edited in a drawer cannot have drafts.

## Live collections

A live collection publishes at every save. So the plugin checks creating and saving a document the way it checks publishing: `serverPublishValidation` runs in addition to `serverValidation`. A save of an existing document checks only the [validation scopes](./validation.md#validation-scopes) it changes.

- **No history.** The plugin records no version.
- **The document's page** has no status, no publish actions, and no history. Its header says that changes go live when you save, and its button is **Save**.
- **Refused actions.** For a live collection, the server refuses to publish, unpublish, discard changes, or restore a version.
- **Leaving the storefront.** A document leaves the storefront only when you delete it.

> [!NOTE]
> If you turn drafts off, the versions recorded before stay stored, but the plugin no longer reads them.

## Collections with drafts

A document has a status, which the Admin shows as **Draft**, **Published**, or **Published with changes**:

- **A new document** is a draft. Creating it records version 1.
- **A draft** is saved with **Save**. Saving writes the document's row and records a version. The Store API does not serve a draft.
- **A published document** is saved with **Save draft**. The document's row, which the Store API serves, stays as it is. Saving records a draft version only, checked for its shape. When you publish the document, the plugin checks the fields that publishing requires and the unique values.

A save checks only the [validation scopes](./validation.md#validation-scopes) it changes. Publishing always checks the whole document.

## Document actions

An editor runs each action from the document's page, as [Publishing](./user-guide/documents.md#publishing) in the user guide shows. What each action does:

- **Publish** makes the latest saved version live by writing its content to the rows the Store API serves. It also records a published version. Publishing checks:
  - the fields that publishing requires
  - the document's areas
  - the unique values against the other documents
  - the document's relationships
- **Publish changes** does the same for the draft that waits to be published.
- **Unpublish** takes the document off the storefront. The status becomes draft, `mostra_published_at` is cleared, and the history records an `unpublish`. If a draft waits to be published, the Admin keeps editing that draft.
- **Discard changes** returns the document to its published content, so the newest published version becomes the one the Admin edits. Nothing is deleted. The discarded drafts stay in the history, and the next version you save is numbered after them.
- **Delete** takes the document off the storefront and deletes it, with its areas, blocks, and versions. The Admin cannot bring it back.

Publishing takes the latest *saved* version, and is refused when there is nothing new to publish. The current config applies to it:

- **A field or an area you removed from the config** after the draft was saved, in a block type too. The plugin publishes the draft without it.
- **A block type you removed from an area.** A block of that type that is only in the draft stops the publish, and the error names the block.

In the workflows' `validate` hook, your own code can refuse to create, save, publish, unpublish, or delete a document. For example, it can refuse a write to a document that another document points at. [Validate hook](./events-and-hooks.md#validate-hook) explains how.

## Edit conflicts

Two editors cannot overwrite each other's work without seeing it. When an editor saves, publishes, discards changes, or restores a version, the Admin sends the number of the version that the editor's form showed.

- **Someone saved a newer version since.** The server refuses the change. Its message names that version and the id of who saved it: `Version 7 was saved by user_01J... after the one you edited. Reload to see it.` When a secret API key made that write, the id is the key's.
- **The form showed a version, and the document now has none.** The server refuses the change with `The document changed after you opened it. Reload to see it.`

In both cases the Admin offers **Reload**.

## Version history

Each save, publish, unpublish, and restore records a version: its number, what created it, the fields it changed, who made it, and when. A document's page lists the versions, and an editor restores one from there, as [History](./user-guide/documents.md#history) in the user guide shows.

## Restoring a version

Restoring a version saves its content as a new draft version. Nothing is overwritten, and nothing goes live until you publish it. Meanwhile, a published document keeps serving its published content.

- **The current config applies.** The plugin passes the old content through the current config first, so a column that is no longer configured is left out.
- **Checked like any save.** You cannot restore a version whose relationship names a document that has since been deleted.
- **The current version.** The version you are editing has nothing to restore.
- **Your `validate` hook.** The hook you attach to the save workflow runs for a restore too, with `change_type: "restore"`.

## Version limit

A document keeps 50 versions. When it records one more, the plugin deletes the oldest versions beyond the limit. It never deletes the latest version or the newest published one, which the Admin edits and the history restores. Set your own limit at the config's root:

```ts
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"

export const cmsConfig = defineConfig({
  // ...module, collections
  versions: { maxPerDocument: 20 },
})
```
