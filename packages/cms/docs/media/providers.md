# Media providers

This page explains the media provider, which stores the files of every media field. It covers how you set it up, what `FileMediaProvider` does, and how to write your own. [Media](./index.md) covers the media fields themselves.

## Provider setup

You name the provider once per config, in `media`. There is no default provider.

```ts
// src/cms/config.ts
import { defineConfig, FileMediaProvider } from "@mostrajs/cms"

export const cmsConfig = defineConfig({
  module: CONTENT_MODULE,
  collections: [/* ... */],
  media: {
    provider: {
      resolve: FileMediaProvider,
      options: {
        maxFileSize: 5 * 1024 * 1024,
        mimeTypes: ["image/*", "application/pdf"],
      },
    },
  },
})
```

`media` is a `MediaConfig`:

```ts
type MediaConfig = {
  provider: {
    resolve: MediaProviderClass
    options?: Record<string, unknown>
  }
}
```

| Option | Type | Default | Description |
|---|---|---|---|
| `provider.resolve` | the provider's class | none | The class of the provider, not an instance. |
| `provider.options` | object | - | Passed to the `validateOptions` method of the class when the plugin reads the config, and to the constructor. |

The plugin creates the provider in each workflow step that needs it, and passes it that step's container.

### Missing provider

- **The config has a media field but no `media.provider`** - the plugin refuses the config with `media "<field>" needs media.provider in the config`.

### `FileMediaProvider`

`FileMediaProvider` stores files through Medusa's File Module and has no table of its own. A field that uses it holds the file key from the File Module, so the field takes `stores: "id"` only.

| Option | Type | Default | Description |
|---|---|---|---|
| `maxFileSize` | number, in bytes | 10 MB (`10485760`) | The largest file an upload may have. The upload route refuses a larger file, and the Admin's drop zone shows the limit and refuses a larger file before uploading it. |
| `mimeTypes` | `string[]`, exact types or `type/*` | any type | The types a file may have. The server refuses a file of any other type with `The file type "<type>" is not allowed`. |

[File types](./index.md#file-types) explains how this `mimeTypes` relates to the `admin.mimeTypes` of a field. The server enforces the provider's list. A field's list narrows what the field's picker offers.

The server checks `mimeTypes` against the type the client sends, the `Content-Type` of the upload. The check guards against a mistake, not against a crafted file.

### `FileMediaProvider` errors

When it reads the config, the plugin checks both options and every field that uses the provider. It refuses the config in these cases:

- **`maxFileSize` is not a positive number** - `file media provider: "maxFileSize" must be a positive number of bytes`
- **`mimeTypes` is not a non-empty list of MIME types** - `file media provider: "mimeTypes" must list MIME types, such as "image/png" or "image/*"`
- **A field has `stores: "url"`** - `media "<field>" stores "url", but the media provider "file" stores only "id"`

### `FileMediaProvider` records

A record from `FileMediaProvider` holds the file key from the File Module and the URL that the file provider returns:

```json
{ "id": "team-01JD8Q2W.png", "url": "https://cdn.example.com/team-01JD8Q2W.png" }
```

The record returned for an upload also holds `filename`, `mime_type`, and `size`. When you read the document later, these keys are missing, as the File Module does not keep them.

> [!WARNING]
> The URL comes from the file provider. With S3, it can be a signed URL that expires. A storefront should use the URL it reads and not keep a copy. A signed URL is not worth storing either, which is why `FileMediaProvider` stores the file key.

You cannot search `FileMediaProvider`, as the File Module finds a file by its key only. With this provider, the Admin offers upload only, with no library to choose from.

## Custom providers

Write a provider when your files live where the File Module does not reach, or when you want a library that editors can search. Such a place can be:

- a module of your own with an asset table,
- another plugin's media,
- an external service.

Extend `AbstractMediaProvider` and name your class in the config.

### Provider members

| Member | What it does |
|---|---|
| `static identifier` | A name for logs and errors, such as `"my-media"`. Required. |
| `static stores` | The values a field may store for this provider, the ones `retrieve` can read by: `["id"]`, `["url"]`, or both. Required and not empty. |
| `static validateOptions(options)` | Runs when the plugin reads the config, and throws when `media.provider.options` are wrong. When you leave it out, the provider accepts any options. |
| `constructor(container, options)` | Inherited. Keeps the step's container as `this.container` and the options as `this.options`. Resolve the modules you need from `this.container`. |
| `get maxFileSize()` | The largest upload, in bytes. Required. The upload route and the Admin's drop zone use it. |
| `get mimeTypes()` | The MIME types an upload may have, exact or `type/*`. The default, `undefined`, accepts any type. |
| `retrieve(values, by)` | Reads the records whose `id` or `url` is among `values`. `by` says which of the two, from the field's `stores`. Return the records in any order, and leave out the values you found no record for. |
| `upload(file)` | Stores a `MediaUpload` and returns the record of the stored file. The plugin has already checked `mimeTypes` and `maxFileSize`. |
| `delete(media)` | Removes what `upload` stored. The plugin calls it only to undo an upload when the upload's workflow fails. |
| `list(query)` | Optional. Searches the records for a `MediaListQuery` and returns a `MediaList`. Without it, the provider cannot be searched, and the Admin offers upload only. |

### Provider types

`upload` takes the file, with its `content` as a `Buffer`:

```ts
type MediaUpload = {
  filename: string
  mimeType: string
  content: Buffer
}
```

`list` takes a search and returns a page of records. An entry of `mime_type` may be `type/*`.

```ts
type MediaListQuery = {
  q?: string
  mime_type?: string[]
  limit: number
  offset: number
}

type MediaList = {
  media: Media[]
  count: number
}
```

A record you return is a `Media`, as [Media records](./index.md#media-records) shows. It always has `id` and `url`. Add `filename`, `mime_type`, `size`, `thumbnail_url`, and keys of your own when you have them.

> [!WARNING]
> Return only what a storefront may see, as the Store API returns the whole record.

Changing the provider does not move stored values. Values the new provider cannot read come back as `null` or drop out of lists. So move the files and their values with a script of your own first.

### Registering a provider

`resolve` takes the class. `options` reach the class's `validateOptions` method and `this.options`. A field may store a URL when the class's `stores` lists `"url"`:

```ts
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import { MyMediaProvider } from "./my-media-provider"

export const cmsConfig = defineConfig({
  module: CONTENT_MODULE,
  collections: [
    {
      // ...
      fields: {
        cover: { type: "media", label: "Cover", stores: "url" },
      },
    },
  ],
  media: { provider: { resolve: MyMediaProvider, options: { maxFileSize: 20 * 1024 * 1024 } } },
})
```

### Provider errors

When it reads the config, the plugin checks the shape of the class. It refuses a class:

- **without `retrieve`, `upload`, `delete`, or `validateOptions`**
- **without a static `identifier`**
- **without a static `stores`** of `"id"`, `"url"`, or both
- **whose `validateOptions` does not accept the options**

> [!NOTE]
> The plugin does not call the provider when it reads the config. If the provider cannot reach its module, it fails the first time a document is read or a file is uploaded.
