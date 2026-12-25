# Media

This page explains how a media field holds files, how you add one, and what a read returns. [Media providers](./providers.md) covers the provider that stores the files, and [Fields](../fields.md) the options every field shares.

## Concepts

A media field holds one file or several, and the media provider stores them. The column of the field does not hold the file itself. It holds the value the provider finds the file by: the `id` or the `url` of the file's record, as the field's `stores` option sets. A record is what the provider returns for a file, shown in [Media records](#media-records).

When the Admin or the Store API reads a document, the plugin asks the provider for the records. The plugin then returns each record in place of the stored value.

Media has two layers, and you set up each one in its own place:

- **The provider**, set by `media.provider` in your config, decides what a field can store. It uploads a file, reads records back, and searches them when it can. The plugin ships `FileMediaProvider`, and you can write your own.
- **The storage** is up to the provider. `FileMediaProvider` hands files to Medusa's File Module. The file provider that your `medusa-config.ts` sets up for the File Module decides where the files end up, such as a local folder or S3. With S3, a file's URL is signed and expires. If your files are public, give `FileMediaProvider` a `publicUrl`, an address or a function, and the URL never changes. The section on [public URLs](./providers.md#filemediaprovider-public-urls) explains it.

## Adding a media field

A media field has `type: FieldType.MEDIA` and a `stores` option. A field for one file sits on a text column. A field for several files has `multiple: true` and sits on an array column. The column keeps the files in the order the editor puts them.

- **`type`** (`FieldType.MEDIA`) - Makes the field a media field.
- **`stores`** (`MediaReference.ID` or `MediaReference.URL`) - What the column holds for a file, one that the provider can read. `MediaReference` is exported from `@mostrajs/cms`.
- **`multiple`** (boolean, optional) - Holds several files, on an array column, in the order the editor puts them.
- **`max`** (number, optional) - The most files a `multiple` field holds. Default: no limit.
- **`admin.mimeTypes`** (string[], optional) - The MIME types the picker of the field offers. Default: the types in [File types](#file-types).

```ts
// src/modules/content/models/content-page.ts
export const ContentPage = model.define("content_page", {
  // ...
  cover: model.text().nullable(),
  gallery: model.array().nullable(),
  brochure: model.text().nullable(),
})
```

```ts
// src/cms/config.ts, the collection's fields, with FieldType and MediaReference from "@mostrajs/cms"
fields: {
  // one file, on a text column
  cover: { type: FieldType.MEDIA, label: "Cover", stores: MediaReference.ID },
  // several files, on an array column, at most 6
  gallery: {
    type: FieldType.MEDIA,
    label: "Gallery",
    stores: MediaReference.ID,
    multiple: true,
    max: 6,
  },
  // the picker offers PDF files only
  brochure: {
    type: FieldType.MEDIA,
    label: "Brochure",
    stores: MediaReference.ID,
    admin: { mimeTypes: ["application/pdf"] },
  },
},
```

You add a media field to the `fields` of a block the same way.

As with any field, a schema decides whether the field must be filled (see [Validation](../validation.md)):

- **A single file** - `serverValidation: z.string()`
- **Several files** - `serverValidation: z.array(z.string())`

Store ids rather than URLs when you can. An id survives a change of domain or CDN, and a URL needs no lookup only when your provider can read by it.

### File types

- **`admin.mimeTypes`** sets the types that the picker of a media field offers and accepts, as exact types or `type/*`. Without it, the picker takes JPG, PNG, and WebP.
- **The server's rule** comes from the media provider. `FileMediaProvider` takes `mimeTypes` in its options and refuses an upload of any other type. Without `mimeTypes`, it accepts any type.

### Media field errors

- **`stores`** is `MediaReference.ID` or `MediaReference.URL`, and one that the provider can read.
- **A field for one file** sits on a text column, and a `multiple` field sits on an array column.
- **`admin.mimeTypes`**, when given, is a list of MIME types.

## Media records

When you read a document, each record takes the place of its stored value, in the document and in its blocks at any depth:

- **One file** comes back as its record. It is `null` when the provider finds no record for the stored value, such as when the file was deleted from storage.
- **Several files** come back as a list of records in the stored order. The list leaves out the values the provider found no record for.
- **An empty field** stays `null`.

A record is a `Media`:

```ts
type Media = {
  id: string
  url: string
  filename?: string
  mime_type?: string
  /** The file's size in bytes. */
  size?: number
  thumbnail_url?: string
  [key: string]: unknown
}
```

A record always has `id` and `url`, and it has the other keys when the provider knows them. A provider may add keys of its own, and the Store API returns them unchanged. Here is a document as the Store API returns it:

```json
{
  "id": "cntpage_01JD8...",
  "title": "About us",
  "cover": {
    "id": "team-01JD8Q2W.png",
    "url": "https://cdn.example.com/team-01JD8Q2W.png"
  },
  "gallery": [
    {
      "id": "office-01JD8Q3A.jpg",
      "url": "https://cdn.example.com/office-01JD8Q3A.jpg"
    }
  ],
  "brochure": null
}
```

A file removed from storage reads as `null` in a single field and drops out of a list. The Admin and the Store API still read the document.

### Media value errors

When you save a document, the plugin checks that every media value in the request body has a record:

- **A value has no record** - the plugin refuses it at the field that holds it, with `The file "<value>" was not found`.

Saving does not check the file type, as a stored file need not carry one.

## Media picker

In the Admin, each media field shows a drop zone, and a library when the provider can be searched. [Media](../user-guide/media.md) in the user guide shows both. What sets them:

- **Types and size.** The drop zone takes the types of the field's `admin.mimeTypes` and the provider's `maxFileSize`, and refuses any other file before uploading it.
- **Uploads on save.** The Admin uploads a file when the editor saves the document, before it sends the document. If saving fails after the upload, the file stays in storage, and the next save uses it without uploading it again. The plugin cleans the file's name before the upload, so `Café photo #1.JPG` is stored as `cafe-photo-1.jpg`.
- **The library** shows when the provider has a `list` method. It lists the provider's records of the field's types, with a preview from `thumbnail_url`, or from `url` without one.

[Admin API](../admin-api.md#media) lists the routes the picker uses.
