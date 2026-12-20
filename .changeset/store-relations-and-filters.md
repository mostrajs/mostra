---
"@mostrajs/cms": minor
---

A `relationship` field holds several documents through a `manyToMany`, and the Store API answers related documents in `fields` and filters a list by dates, `$and`, `$or`, and relations.

**Behaviour changes - read before upgrading**
- Extend your module's service from `MostraService` in place of `MedusaService`. It takes the same models and keeps the generated methods. Without it, a Store API read that names a relation in `fields` answers `500`.

  ```ts
  import { MostraService } from "@mostrajs/cms"

  class ContentModuleService extends MostraService({ ContentPage, ContentTag }) {}
  ```

- A Store API document answers `mostra_status`, always `published`. A storefront that checks the answer against its own type adds the key.

**Features**
- A `relationship` field on the key of ids of a `manyToMany`, such as `tag_ids`, holds a list of ids. The Admin picks several documents, and every write checks each id.
- `mostra_created_by` and `mostra_updated_by`, the users who created and last updated a document, come when `fields` names them, such as `fields=+mostra_created_by`.
- Related documents in `fields`, such as `fields=+tags.name` or `*tags`, once your middleware adds the paths to `req.allowed` with `allowFields`. A related document is published, and a draft one is left out.
- `store: { filterable: true }` takes a `relationship`, `select`, `combobox`, `text_list` and `date` field. A `date` takes `$eq`, `$ne`, `$in`, `$nin`, `$gt`, `$gte`, `$lt` and `$lte`.
- The list route takes `$and` and `$or`, and a filter per relation: `?posts[id][$exists]=true` lists the tags that have a published post.
- Every write clears the cached Store API reads of each collection with a relation to the collection written.
