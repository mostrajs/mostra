# Editing documents

This page shows how to fill in a document's form, save it, publish it, and go back to an earlier version. [Blocks](./blocks.md), [Rich text editor](./rich-text-editor.md) and [Media](./media.md) cover the parts of a form that have tools of their own.

## Form

A document's page shows its fields in sections, as cards in the main column and in the side column. A section may split its fields into tabs, or hold a header you open and close. A closed header and a tab you are not on show how many errors their fields hold, such as **2 errors**.

- **(Optional)** after a label means the field may stay empty.
- **(Required to publish)** means you can save the document without the field, but not publish it.
- **If you fill in anything here, also fill in**, in a tab or a group, names the fields that part needs. Leave the whole part empty, or fill in the fields it names.
- **Incomplete**, on a tab or a header, means that part is filled in only in part.
- **Clear**, at the end of a list of options, empties the field.
- **Already used by another document** means another document holds the value, which must be unique. Click **Use about-us-2**, or the value the button offers, to take a free one.
- **A slug**, the last part of a page's address, fills from the title as you type. On a document that exists, it is locked, as changing it changes the document's address. Click **Unlock** to change it.

A new document's form holds only its fields. You add its blocks once it is created.

## Saving

The page's header holds the button that saves the document, and a note on when your changes go live:

- **Changes go live when you publish.** The collection has drafts. **Save** keeps your changes in a draft, and nothing reaches the storefront until you publish. On a published document, the button is **Save draft**, and the storefront keeps showing the published content until you publish the draft.
- **Changes go live when you save.** The collection has no drafts. **Save** puts your changes on the storefront at once, and the page has no status and no history.

A document edited in a drawer over the table saves the same way, live, and has no status, history, or blocks. Delete it from the table.

A save asks only for the required fields of the sections you changed. You can save one section now and fill in another later. Publishing needs every required field.

While a save, a publish, or another action runs, the form is locked and its button shows a loader. A message then says whether it worked. If a save fails, the form keeps what you typed, and shows each problem at its field or in the message.

## Publishing

The **Status** section of a document's page holds the actions that change what the storefront shows. Two more are in the action menu of the page's header:

| Action | Where | Shown for |
|---|---|---|
| **Publish** | **Status** | a draft |
| **Publish changes** | **Status** | a published document with a newer draft |
| **Unpublish** | **Status** | a published document |
| **Discard changes** | the action menu | a published document with a newer draft |
| **Delete** | the action menu | any document but one-of-a-kind content |

Each action asks you to confirm it.

- **Publish** and **Publish changes** put the last saved version on the storefront.
- **Unpublish** takes the document off the storefront and makes it a draft.
- **Discard changes** returns the document to its published content. The discarded draft stays in the history.
- **Delete** takes the document off the storefront and deletes it, with its blocks and its history. It cannot be undone.

While the form holds unsaved changes, **Publish**, **Publish changes** and **Unpublish** wait and show **Save your changes first**.

## History

The **History** section, in the side column, lists the versions of the document, newest first, ten at a time. **Show more** lists ten more. The version you are editing is marked **Current**. Each version shows:

- its number and what created it: **Saved**, **Published**, **Unpublished**, or **Restored from version** with the number it came from
- the fields it changed
- who created it, and when

Click a version to see its content, read-only, in the main column. **Back to latest** returns to the version you are editing.

### Restoring a version

Click **Restore this version** on an earlier version. Its content becomes a new draft, and nothing goes live until you publish. Save your changes first, as restoring waits while the form holds unsaved ones.

## Edit conflicts

When a colleague saved the document after you opened it, your next save, publish, discard, or restore is refused. So you never overwrite their work without seeing it. The message names the newer version, and **Reload** shows it. Then make your change again.

One-of-a-kind content has no versions. When a colleague saved it first while your form was open, your save is refused. The message is **This collection holds one document, which already exists. Edit it instead.** On a page, click **Reload** to see their content. In a drawer, what you typed stays, and **Save** saves it over theirs in that section.
