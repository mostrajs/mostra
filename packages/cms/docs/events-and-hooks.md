# Events and hooks

This page explains how your code reacts to a write and how it refuses one. It covers the events the plugin emits and the `validate` hook of its write workflows. [Workflows](./workflows.md) covers the workflows themselves.

## Events

Every write workflow emits one event after its last write. This way, your subscribers learn of every change. That includes the changes made in the Admin, since the Admin writes through the same workflows.

> [!NOTE]
> [Events and Subscribers](https://docs.medusajs.com/learn/fundamentals/events-and-subscribers) in Medusa's docs explains how a subscriber listens to an event.

| Event | Data | Emitted by |
|---|---|---|
| `cms.document.created` | `{ collection, id, status }` | creating a document |
| `cms.document.updated` | `{ collection, id, action, status }` | saving, publishing, unpublishing, discarding, or restoring a document |
| `cms.document.deleted` | `{ collection, id }` | deleting a document |

### Event data

The package root exports the event names as `DocumentEvents`, the values of `status` and `action` as the enums `DocumentStatus` and `DocumentUpdateAction`, and the data types as `DocumentCreatedEventData`, `DocumentUpdatedEventData`, and `DocumentDeletedEventData`:

```ts
// Exported from "@mostrajs/cms"
const DocumentEvents = {
  DOCUMENT_CREATED: "cms.document.created",
  DOCUMENT_UPDATED: "cms.document.updated",
  DOCUMENT_DELETED: "cms.document.deleted",
} as const

enum DocumentStatus {
  DRAFT = "draft",
  PUBLISHED = "published",
}

enum DocumentUpdateAction {
  SAVE = "save",
  PUBLISH = "publish",
  UNPUBLISH = "unpublish",
  RESTORE = "restore",
  DISCARD = "discard",
}

type DocumentCreatedEventData = {
  collection: string
  id: string
  status: DocumentStatus
}

type DocumentUpdatedEventData = {
  collection: string
  id: string
  action: DocumentUpdateAction
  status: DocumentStatus
}

type DocumentDeletedEventData = {
  collection: string
  id: string
}
```

- **`action`** says what the update did: `save`, `publish`, `unpublish`, `restore` or `discard`. Only `publish` and `unpublish` change what the Store API serves. In a collection without drafts, saving a document gives `publish`, as the change is live at once.
- **`status`** is the document's status after the write, `draft` or `published`.
  - Creating a document in a collection without drafts gives `published`.
  - Saving a published document in a collection with drafts gives `published`, as the draft waits beside the live content.
- **The data carries ids only.** Read the document itself in your subscriber. Use `getPublishedCmsDocumentWorkflow` to read what the Store API now serves.

> [!NOTE]
> The event follows a successful write. Medusa releases the events of a workflow when the workflow completes. So if a write fails, or a `validate` hook refuses it, the workflow emits no event.

### Subscribing

A subscriber is the place for a side effect after a write, such as telling your storefront to refresh a page. This subscriber reacts when a page goes live or is taken down:

```ts
// src/subscribers/cms-page-changed.ts
import type {
  SubscriberArgs,
  SubscriberConfig,
} from "@medusajs/framework"
import {
  DocumentEvents,
  DocumentUpdateAction,
  type DocumentUpdatedEventData,
} from "@mostrajs/cms"

export default async function cmsPageChanged({
  event: { data },
  container,
}: SubscriberArgs<DocumentUpdatedEventData>) {
  if (data.collection !== "page") {
    return
  }

  if (
    data.action !== DocumentUpdateAction.PUBLISH &&
    data.action !== DocumentUpdateAction.UNPUBLISH
  ) {
    return
  }

  const logger = container.resolve("logger")

  logger.info(`Page ${data.id} is now ${data.status}`)
}

export const config: SubscriberConfig = {
  event: DocumentEvents.DOCUMENT_UPDATED,
}
```

## Validate hook

Some rules cannot live in the config, such as one that reads other records or data the plugin does not know. Such a rule goes into the `validate` hook of a write workflow. The handler you attach refuses the write by throwing an error.

> [!NOTE]
> [Workflow Hooks](https://docs.medusajs.com/learn/fundamentals/workflows/workflow-hooks) in Medusa's docs explains how you attach a handler to a hook.

This handler keeps a page that other content links to published and in place:

```ts
// src/workflows/hooks/cms-documents.ts
import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import {
  deleteCmsDocumentWorkflow,
  listCmsReferencesWorkflow,
  unpublishCmsDocumentWorkflow,
} from "@mostrajs/cms/workflows"

// A page another document links to stays published and in place.
const validatePageNotInUse = async (
  container: MedusaContainer,
  collection: string,
  id: string
): Promise<void> => {
  if (collection !== "page") {
    return
  }

  const { result: references } = await listCmsReferencesWorkflow(
    container
  ).run({
    input: { collection, id },
  })

  if (references.length > 0) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "This page is linked from other content"
    )
  }
}

deleteCmsDocumentWorkflow.hooks.validate(
  async ({ collection, document }, { container }) => {
    await validatePageNotInUse(container, collection, document.id)
  }
)

unpublishCmsDocumentWorkflow.hooks.validate(
  async ({ collection, document }, { container }) => {
    await validatePageNotInUse(container, collection, document.id)
  }
)
```

### Hooked workflows

| Workflow | The handler runs when |
|---|---|
| `createCmsDocumentWorkflow` | a document is created |
| `updateCmsDocumentWorkflow` | a document is saved, or a version is restored, with `input.change_type` set to `"restore"` |
| `publishCmsDocumentWorkflow` | a document is published |
| `unpublishCmsDocumentWorkflow` | a document is unpublished |
| `deleteCmsDocumentWorkflow` | a document is deleted |

Discarding changes and the Admin's live validation run no handler.

### Handler input

```ts
{
  input, // the workflow's input
  collection, // the collection's slug
  document, // the document as stored; null in a create
}
```

- **Every collection.** One handler serves every collection, so it returns early for the collections it does not guard.
- **A published document.** For a published document, the stored row in `document` is the live content, not the draft.
- **Unpublishing.** When a document is unpublished, `document` comes without its areas.

### Handler timing

- **Once per write**, after the plugin's own checks and before anything is written. When the handler refuses the write, there is nothing to undo, and the workflow emits no event.
- **In an update, before the body is checked.** `input.document` holds what the editor sent. That can be a part of the document, as [Reading the whole document](#reading-the-whole-document) explains.
- **In the request.** Keep the handler to a check. Put a side effect that follows a write in a subscriber to the `cms.document.*` events.

### Reading the whole document

`input.document` holds only what the client sent. A save from the Admin sends the [validation scopes](./validation.md#validation-scopes) the editor changed, so a field of another section is missing from it. To check a field that may be missing, read the stored document under the sent one:

```ts
// src/workflows/hooks/cms-documents.ts
import { MedusaError } from "@medusajs/framework/utils"
import { updateCmsDocumentWorkflow } from "@mostrajs/cms/workflows"

updateCmsDocumentWorkflow.hooks.validate(
  async ({ input, collection, document }) => {
    if (collection !== "product_settings") {
      return
    }

    const values = { ...document, ...input.document }

    if (values.days === null && values.note) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Add the number of days"
      )
    }
  }
)
```

The values are complete in a collection without drafts, and for a draft that was never published. A published document in a collection with drafts keeps its changes in a draft version, and `document` is the live content. Read the draft with `getCmsDocumentWorkflow`:

```ts
// src/workflows/hooks/cms-documents.ts
import {
  getCmsDocumentWorkflow,
  updateCmsDocumentWorkflow,
} from "@mostrajs/cms/workflows"

updateCmsDocumentWorkflow.hooks.validate(
  async ({ input, collection, document }, { container }) => {
    if (collection !== "page") {
      return
    }

    const { result } = await getCmsDocumentWorkflow(container).run({
      input: { collection, id: document.id },
    })
    const values = {
      ...document,
      ...result.latest_version?.snapshot,
      ...input.document,
    }

    // ...check the values
  }
)
```

In this snapshot, a media field comes as its record, not as the stored value.

In a create, `document` is `null`. The first save of a singleton also sends only the sections the editor changed. A field missing from `input.document` gets its [default value](./fields.md#default-values), or stays empty.

### Refusing a write

To refuse a write, throw a `MedusaError`, with the type `NOT_ALLOWED` for a broken rule. The route answers `400`, and the Admin shows the error's message in the toast. You write the message, in your editors' language.

### One handler per hook

Medusa takes one handler per hook, so combine your rules in that handler. When two writes share a rule, write the rule as one function and call it from both handlers. In the example above, `validatePageNotInUse` refuses both unpublishing and deleting a page that is in use.

> [!WARNING]
> The handler attaches to the workflow you import. Import the workflow from `@mostrajs/cms/workflows`, and make sure that import resolves to the copy Medusa loads. If `node_modules` holds a second copy of the package, that copy takes the handler without an error, and the plugin's routes never run it.
