# Getting started

This page takes your project from installing the plugin to a first page that the Admin edits and the Store API serves. [Models](./models.md) and [Collections](./collections.md) explain each step further.

## Installation

```bash tab="npm"
npm install @mostrajs/cms
```

```bash tab="yarn"
yarn add @mostrajs/cms
```

```bash tab="pnpm"
pnpm add @mostrajs/cms
```

## First collection

**1. A module with your content models.** Each collection's model carries the columns the plugin writes: `status`, `published_at`, `created_by`, and `updated_by`. [Models](./models.md) covers what else a model needs.

```typescript
// src/modules/content/index.ts
import { MedusaService, Module, model } from "@medusajs/framework/utils"

export const ContentPage = model.define("content_page", {
  id: model.id({ prefix: "cntpage" }).primaryKey(),
  title: model.text().nullable(),
  slug: model.text().nullable(),
  status: model.enum(["draft", "published"]).default("draft"),
  published_at: model.dateTime().nullable(),
  created_by: model.text().nullable(),
  updated_by: model.text().nullable(),
})

class ContentModuleService extends MedusaService({ ContentPage }) {}

export const CONTENT_MODULE = "content"

export default Module(CONTENT_MODULE, { service: ContentModuleService })
```

**2. The CMS config.** It tells the plugin how editors edit each model and how the Store API serves it:

```typescript
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import { z } from "@medusajs/framework/zod"
import { CONTENT_MODULE, ContentPage } from "../modules/content"

export const cmsConfig = defineConfig({
  module: CONTENT_MODULE,
  collections: [
    {
      slug: "page",
      model: ContentPage,
      drafts: true,
      labels: { singular: "Page", plural: "Pages" },
      admin: {
        useAsTitle: "title",
        sections: [{ key: "page", fields: ["title", "slug"] }],
      },
      fields: {
        title: { type: "text", label: "Title", serverValidation: z.string() },
        slug: { type: "slug", label: "Slug", from: "title", serverPublishValidation: z.string() },
      },
    },
  ],
})
```

**3. Register both** in `medusa-config.ts`:

```typescript
import { cmsConfig } from "./src/cms/config"

module.exports = defineConfig({
  // ...
  modules: [{ resolve: "./src/modules/content" }],
  plugins: [
    {
      resolve: "@mostrajs/cms",
      options: { config: cmsConfig },
    },
  ],
})
```

**4. Create the tables** of your module and of the plugin:

```bash
npx medusa db:generate content
npx medusa db:migrate
```

The pages appear under **Content** in the Admin, and the Store API serves them at `/store/cms/page`.

The Admin shows a label written as a string the same in every language. [Translations](./translations.md) shows how to translate it.

## Config errors

Medusa checks one rule when it starts: the [table names](./models.md#table-names) of your content models. If a table starts with `mostra_`, Medusa does not start.

The plugin checks everything else the first time something calls the CMS. That can be the Admin opening **Content**, a storefront calling the Store API, or your code running a workflow of the plugin. The plugin then checks the config against your models, and stops at the first rule the config breaks:

- **The server log** shows the problem once, as `[cms] The CMS config is invalid: <where>: <problem>`. `<where>` names the place in the config, such as `collection "page"`.
- **Every CMS route** answers `500`, with the same message, until Medusa restarts.
- **Every workflow of the plugin** throws the same error.

Fix the problem and restart Medusa. The next problem shows, if there is one. The other pages quote only the `<problem>` part of each message.

## Testing the config

`validateConfig(config)` from `@mostrajs/cms` runs the same checks against your models, and throws at the first problem. Call it in a test of your project, so a broken config fails the test rather than the first request after a deploy:

```ts
// src/cms/__tests__/config.unit.spec.ts
import { validateConfig } from "@mostrajs/cms"
import { cmsConfig } from "../config"

it("accepts the CMS config", () => {
  expect(() => validateConfig(cmsConfig)).not.toThrow()
})
```

Continue with [Models](./models.md) and [Collections](./collections.md).
