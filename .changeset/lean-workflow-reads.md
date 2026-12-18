---
"@mostrajs/cms": patch
---

The workflows that create, save and read a document skip the reads their collection does not need, and `getCmsCollectionStep` also returns whether a collection is a singleton.

**Features**
- `CollectionOptions`, which `getCmsCollectionStep` returns, has `singleton`.
