---
"@mostrajs/cms": minor
---

**Breaking:** the steps that publish, unpublish and discard a document check it in a `validate` step of their own. A publish follows the current config, and undoing a failed delete no longer loses blocks.

**Behaviour changes - read before upgrading**
- The upgrade needs no migration and no change of the config. The points below concern you only when you build a workflow of your own from the steps of `@mostrajs/cms/workflows`. The exported workflows take the same input and return the same result.
- `prepareCmsPublishStep` no longer refuses a document with nothing new to publish. Call `validateCmsPublishStep` before it. It also takes `content` in place of `latest`, which is the latest snapshot without what the config no longer has:

  ```ts
  validateCmsPublishStep({ stored, latest })

  const { snapshot: content } = prepareCmsVersionSnapshotStep({
    collection: input.collection,
    document: transform({ latest }, ({ latest }) => latest?.snapshot ?? {}),
  })
  const write = prepareCmsPublishStep({
    collection: input.collection,
    stored,
    content,
  })
  ```

- `prepareCmsUnpublishStep` no longer refuses a document that is not published. Call `validateCmsUnpublishStep({ stored })` before it.
- `prepareCmsDiscardStep` is now `validateCmsDiscardStep`, and its input type `ValidateCmsDiscardInput`. It takes and returns the same values.
- `deleteCmsDocumentContentStep` takes the `id` of the document in place of `stored`.
- An error about the whole document whose message starts like an error of a field, such as `title: and slug must differ`, now comes from the Admin API as `: title: and slug must differ`. If your code reads the lines of these messages, take a line that starts with `: ` as an error without a field.

**Fixes**
- You can publish a draft saved before you removed a field or an area from the config. The publish was refused with `Unknown field`, and the form had no such field to correct. The draft is now published without it.
- When a delete, a save or a publish fails and is undone, the document keeps its blocks in an area you removed from the config and its blocks nested deeper than `maxDepth`. They were deleted before.
- A message of your own schema with a line break shows as one error at its field, not as two.
- An error about the whole document whose message starts like `title:` no longer shows at that field.
- A list sent to the Admin API in place of a document gets one error, without `Required` for each required field.

**Features**
- The package exports the type `EditMode`, which is `"page" | "drawer"`.
