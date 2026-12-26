# Overview

Mostra is a CMS that runs inside your Medusa v2 project. Your content lives in your own data models and database, editors manage it in the Admin, and the Store API serves it to your storefront.

These docs are for the developers who set it up and build on it. Start with [Getting started](./getting-started.md).

> [!TIP]
> Editors who work in the Admin have a [User guide](./user-guide/index.md) of their own.

## Parts

- **Your models.** A module of your own holds your content as data models, in your store's database. The plugin adds no table for your content, and your module's service extends the plugin's `MostraService`. [Models](./models.md) lists what a model needs.
- **The CMS config.** One typed config tells the plugin how editors edit each model and what the Store API serves. It lists your [collections](./collections.md) of documents, the [blocks](./blocks.md) a page is built from, and the [fields](./fields.md) of each.
- **The Admin.** Editors find your collections under **Mostra**, in tables and [forms](./forms.md). A collection with drafts adds publishing and a history of [versions](./drafts.md). [Pages and tables](./admin.md) covers the pages.
- **The Store API.** Your storefront reads the published documents from the [Store API](./store-api.md), with their related documents and filters. It renders their rich text with the [renderers](./rich-text/rendering.md) of the editor's package.
- **Your own code.** The plugin's [workflows](./workflows.md) let your routes and subscribers read and write documents with the checks the Admin runs. Its [events](./events-and-hooks.md) tell your code what changed, and its `validate` hook refuses a write you do not allow.

## Reading path

1. Set up the plugin and a first collection with [Getting started](./getting-started.md).
2. Read [Models](./models.md) and [Collections](./collections.md) before you add your own content.
3. Look up each field type in [Fields](./fields.md), and page-builder content in [Blocks and areas](./blocks.md).
4. Serve the content to your storefront with the [Store API](./store-api.md).
