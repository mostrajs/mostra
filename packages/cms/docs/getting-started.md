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

**1. A module with your content models.** Each collection's model carries four columns that the plugin writes. `collectionColumns()` adds them, and you add the rest. [Models](./models.md) covers what else a model needs.

```typescript
// src/modules/content/models/content-page.ts
import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "@mostrajs/cms"

export const ContentPage = model.define("content_page", {
  id: model.id({ prefix: "cntpage" }).primaryKey(),
  title: model.text().nullable(),
  slug: model.text().nullable(),
  // mostra_status, mostra_published_at,
  // mostra_created_by, mostra_updated_by
  ...collectionColumns(),
})
```

Keep each model in a file of its own in the module's `models` folder. Medusa creates tables only for the models it finds there. The module's `index.ts` adds the model to the service, which extends the plugin's `MostraService`, described in [Models](./models.md#mostraservice):

```typescript
// src/modules/content/index.ts
import { Module } from "@medusajs/framework/utils"
import { MostraService } from "@mostrajs/cms"
import { ContentPage } from "./models/content-page"

class ContentModuleService extends MostraService({ ContentPage }) {}

export const CONTENT_MODULE = "content"

export default Module(CONTENT_MODULE, {
  service: ContentModuleService,
})
```

**2. The CMS config.** It tells the plugin how editors edit each model and how the Store API serves it:

```typescript
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import { z } from "@medusajs/framework/zod"
import { CONTENT_MODULE } from "../modules/content"
import { ContentPage } from "../modules/content/models/content-page"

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
        title: {
          type: "text",
          label: "Title",
          serverValidation: z.string(),
        },
        slug: {
          type: "slug",
          label: "Slug",
          from: "title",
          serverPublishValidation: z.string(),
        },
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

The pages appear under **Mostra** in the Admin, and the Store API serves them at `/store/cms/page`.

The Admin shows a label written as a string the same in every language. [Translations](./translations.md) shows how to translate it.

## Config values

A key with a fixed set of values, such as a field's `type`, takes the value as text. Your editor suggests the values, and TypeScript refuses any other.

TypeScript reads `"text"` in a constant of its own as any `string`, and the config then refuses it. Add `satisfies`, which keeps the exact value:

```ts
import type { FieldConfig } from "@mostrajs/cms"

export const seoFields = {
  seo_title: { type: "text", label: "SEO title" },
} satisfies Record<string, FieldConfig>
```

## Config errors

Medusa checks one rule when it starts: the [table names](./models.md#table-names) of your content models. If a table starts with `mostra_`, Medusa does not start.

The plugin checks everything else the first time something calls the CMS. That can be the Admin opening **Mostra**, a storefront calling the Store API, or your code running a workflow of the plugin. The plugin then checks the config against your models, and stops at the first rule the config breaks:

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

## AI agents

A coding agent can take these steps for you. Mostra's agent skills teach it how to write your models, the CMS config, and your storefront code:

```bash
npx skills add mostrajs/skills
```

[AI agents](./ai-agents.md) explains what the skills do and how agents read these docs.

Continue with [Models](./models.md) and [Collections](./collections.md).
