---
"@mostrajs/cms": minor
---

The CMS workflows run independent reads at once, copy less data between steps, and read versions only where an answer uses them.

**Behaviour changes - read before upgrading**
- A workflow of your own built from the exported steps of `@mostrajs/cms/workflows` changes where it uses these:
  - `deleteCmsCacheStep`, which was `clearCmsCacheStep`, takes the tags to clear, which `prepareCmsCacheTagsStep` decides:
    ```ts
    const tags = prepareCmsCacheTagsStep({ collection, write })
    deleteCmsCacheStep({ tags })
    ```
  - `prepareCmsDeleteStep` and `prepareCmsUnpublishStep` take `{ collection, id }` in place of the stored document.
  - `prepareCmsOldVersionsStep` takes `{ versions, limit }`, the limit from `getCmsVersionLimitStep()`.
  - `listCmsMediaStep` no longer refuses a provider without search. Run `validateCmsMediaSearchStep()` before it.
- A delete in a singleton collection is refused before the document is read, so an unknown id there answers 400 in place of 404.

**Features**
- `getCmsVersionLimitStep`, `prepareCmsCacheTagsStep` and `validateCmsMediaSearchStep` are exported from `@mostrajs/cms/workflows`.
- A save reads and prunes old versions only once a document's version number passes `versions.maxPerDocument`.
- The Admin's document list reads the versions of a page's published documents only.
