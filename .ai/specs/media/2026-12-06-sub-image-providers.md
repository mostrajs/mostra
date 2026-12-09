# Image Providers

**Date:** 2026-12-06
**Status:** review
**Task:** MOS-45
**Area:** backend | admin
**Related:** [main-spec](./2026-12-06-main-spec.md) (M4, M5),
[sub-asset-library](./2026-12-06-sub-asset-library.md)

> Folder: `.ai/specs/media/`
> Filename: `2026-12-06-sub-image-providers.md`

## TLDR

A storefront needs an image in several widths. The plugin asks an image provider for them and stores what
comes back as `mostra_media_format` rows. A provider answers with files, which the plugin stores, or with
URLs, which an outside service renders on request. The package ships one of each: `image-sharp` and
`image-cloudflare`. A host writes its own for a PIM that renders widths. An editor can render the widths
of an image again.

## Problem

The first host renders widths in two ways. `sharp` renders an uploaded file, and the host's PIM renders an
imported one through parameters of its URL. Both are fixed in the code, and the widths are constants.
Another project may want neither, because a CDN such as Cloudflare resizes its images. `sharp` also brings
native code that such a project does not need.

## Current State and Evidence

Paths are in the first host's `apps/backend/src/` unless they start with `node_modules/`.

- `modules/asset/lib/formats/config.ts` - four widths, `thumb` 200, `small` 440, `medium` 960 and `large`
  1800, as WebP at quality 82.
- `modules/asset/lib/formats/plan-asset-formats.ts` - decides which widths an image gets. It never enlarges
  an image, and drops a top width that is barely wider than the one below.
- `modules/asset/lib/formats/render-asset-formats.ts` - renders with `sharp`, one width at a time to limit
  memory. An SVG, an animation or a broken file stays a single file.
- `node_modules/@medusajs/file/dist/loaders/providers.js` - a module loads its providers with
  `moduleProviderLoader` and registers each under a prefix.
- `node_modules/@medusajs/modules-sdk/dist/loaders/module-provider-loader.js` - resolves
  `<plugin>/providers/<name>` from the project, calls `validateOptions`, and stops Medusa's start with
  "perhaps you need to install its package?" when the import fails.
- [Transform via URL](https://developers.cloudflare.com/images/transform-images/transform-via-url/) - the
  address is `https://<ZONE>/cdn-cgi/image/<OPTIONS>/<SOURCE-IMAGE>`, and the source may be an absolute
  URL. The host turns transformations on for its zone.
- [Sources](https://developers.cloudflare.com/images/transform-images/sources/) - Cloudflare takes images
  from the same zone only, until the host allows another origin.
- [Features](https://developers.cloudflare.com/images/optimization/features/) - `fit=scale-down` never
  enlarges. `format=auto` picks the best format for the browser. `format=json` describes the image, its
  size before resizing included. The page does not name the keys of that JSON.
- [Pricing](https://developers.cloudflare.com/images/pricing/) - 5,000 unique transformations a month are
  free. On the free plan, new ones then fail with error 9422. Format and quality do not make a
  transformation unique.
- **Inference:** with four widths, the free plan covers about 1,250 different images a month.

## Target Behavior

- With no provider, an image has its original only, and everything else works.
- With a provider, each uploaded image gets its widths in the same request.
- A reader finds the widths in `asset.formats`, with the same keys for every provider.
- When a provider fails, the upload still succeeds with the original, and the log says why.
- An editor renders the widths of an image again, after the host changes its widths or its provider.
- A host uses several providers, such as one for uploads and one for its PIM.

## Proposed Solution

The media module loads the providers of `images.providers` in their order. For an image, it takes the
first provider whose `supports` answers `true`.

### Alternatives Considered

- **`sharp` as a dependency:** every host would install native code, also one that uses a CDN. The user
  chose a provider (M4).
- **URLs built at read time, with no rows for Cloudflare:** a module link reads rows, so
  `product.assets.formats` would be empty. Each reader would need the plugin's code. Rows keep one shape,
  and rendering again refreshes them.
- **A provider class in the options, as the CMS's media provider:** the CMS needs it because its provider
  reaches other modules. An image provider does not, so Medusa's own mechanism fits (M5).
- **Exactly one provider, as the File Module:** the first host needs two, one for uploads and one for its
  PIM.

## Data Model and Persistence

No new table. This sub-spec fills `mostra_media_format`, and `width` and `height` of the asset. A row
with a `file_id` is a file the plugin stored and deletes. A row without one is a URL of an outside service.

## Contracts

### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `images.sizes` | `{ name: string, width: number }[]` | `thumb` 200, `small` 440, `medium` 960, `large` 1800 | The widths an image gets |
| `images.providers` | `{ resolve, id, options? }[]` | `[]` | The image providers, in the order the plugin asks them |

Names and widths in `images.sizes` are unique, and the plugin sorts them by width.

### The provider

```ts
export abstract class AbstractImageProvider<TOptions = Record<string, unknown>> {
  /** A name for logs and errors. */
  static identifier: string

  /** Checks the options when Medusa starts. Accepts anything by default. */
  static validateOptions(options: Record<string, unknown>): void

  constructor(container: Record<string, unknown>, options: TOptions)

  /** Whether this provider takes the image. By default, every image but an SVG and a GIF. */
  supports(image: ImageSource): boolean

  /** Returns the size of the image and its widths. */
  abstract createFormats(input: CreateImageFormatsInput): Promise<ImageFormats>
}

type ImageSource = {
  url: string
  filename: string
  mime_type: string
  source: string | null
  external_id: string | null
  source_url: string | null
}

type CreateImageFormatsInput = {
  image: ImageSource
  sizes: { name: string; width: number }[]
  /** Reads the original. A provider that works by URL never calls it. */
  getContent: () => Promise<Buffer>
}

type ImageFormats = {
  /** The size of the original, in pixels. */
  width: number
  height: number
  formats: ImageFormat[]
}

type ImageFormat = { name: string; width: number; height: number; format: string } & (
  | { content: Buffer; mime_type: string }
  | { url: string; mime_type?: string }
)
```

`planImageFormats({ width, height, sizes })` is exported from the package root. It is the first host's
plan, and a provider uses it to decide which widths to make. A provider registers with Medusa's
`ModuleProvider`, as any module provider does.

### `image-sharp`

`@mostrajs/media/providers/image-sharp` renders files with `sharp`, an optional peer the host installs.

| Option | Type | Default |
|---|---|---|
| `format` | `"webp"` or `"avif"` | `"webp"` |
| `quality` | number, 1 to 100 | 82 |

It turns an image by its EXIF orientation, and renders one width at a time.

### `image-cloudflare`

`@mostrajs/media/providers/image-cloudflare` builds URLs and stores no file.

| Option | Type | Default |
|---|---|---|
| `zone` | the address of the zone, such as `https://shop.example.com` | required |
| `quality` | number, 1 to 100 | 82 |

It asks `format=json` once for the size of the image, and gives up after 10 seconds. Then it builds one URL
per width:

```
https://shop.example.com/cdn-cgi/image/width=440,fit=scale-down,quality=82,format=auto/https://files.example.com/chair.jpg
```

Its docs say what the host sets up: transformations turned on for the zone, the storage's origin allowed,
and what the free plan covers.

### A host's own provider

A PIM that renders widths by URL gets a provider in the host. Its `supports` answers `true` for
`image.source === "pim"`. Its `createFormats` downloads each width and returns files, or returns the PIM's
URLs when they are public and lasting.

### Rendering again

`POST /admin/media/assets/:id/regenerate`, operation `update`, runs
`regenerateMediaAssetFormatsWorkflow` and answers `{ asset }`. It replaces every width of the asset and
emits `media.asset.updated`. The old files are deleted last. When no provider supports the file, it
answers `400`.

`registerMediaAssetWorkflow` also asks the providers for widths when it creates or updates an image.

## UI/UX

- The **Assets** table shows the widths of each image as badges, and **Original only** without any.
- The row action **Render widths again** shows for an image, to a user with `media_asset:update`.
- The preview uses the narrowest width, and the original when there is none.

## Performance and Cache

- `sharp` renders within the upload request. The first host does this today for files up to 25 MB.
- Rendered files pass through the workflow as base64. Their size is small against the original.
- `image-cloudflare` makes one request per upload, and none per read.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| `image-sharp` is configured and `sharp` is not installed | Medusa does not start, and the error names the provider | Manual check in a host |
| The provider throws, or the file is broken | The asset keeps its original, and the log holds a warning with the reason | Step test |
| Storing a rendered file fails | The upload fails, and every stored file is removed | Workflow test |
| The image is narrower than the smallest width | One width at the image's own size, never enlarged | Unit test of the plan |
| Cloudflare cannot reach the original, as in local development | The asset keeps its original, with a warning | Provider test with a failing request |
| The provider fails while an image is rendered again | The request fails, and the old widths stay | Workflow test |
| The host switches from `sharp` to Cloudflare | Existing widths keep working. Rendering again replaces them and deletes their files | Integration test |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| Cloudflare's free plan runs out, and new widths fail with error 9422 | high | storefront | The docs state the limit and the number of images it covers | The host watches its own usage |
| The host changes its zone, and stored URLs point at the old one | medium | storefront | Rendering again, one asset at a time. A bulk action can follow | Many assets need a script |
| The keys of `format=json` differ from what the provider expects | medium | `image-cloudflare` | P3.1 checks a live answer before the provider is written | Cloudflare may change them |
| A very large image exhausts the memory of `sharp` | medium | backend | One width at a time, and `maxFileSize` | A small file can hold many pixels, which `sharp` limits by default |

**Rollout:** part of `0.1.0`. A host opts in by naming a provider.

**Rollback:** a host removes the provider from its options. Stored widths stay, and new images have their
original only.

## Dependencies

- Phase 1 of [sub-asset-library](./2026-12-06-sub-asset-library.md), and its Phase 2 for the screen.
- `sharp` as a development dependency and an optional peer of `packages/media`. The user approves it
  before P2.1, as the root `AGENTS.md` asks for dependencies.
- A Cloudflare zone for the check of Phase 3, from the user.

## Acceptance Criteria

- [ ] Without a provider, an uploaded image has no `formats` and no error.
- [ ] With `image-sharp`, an image 2,000 px wide gets four WebP files, none enlarged.
- [ ] With `image-cloudflare`, the same image gets four URLs, and the plugin stores one file.
- [ ] `asset.formats` has the same keys for both, read through the API and through a module link.
- [ ] A host without `sharp` installs and runs the plugin.
- [ ] Rendering again after a change of `images.sizes` gives the new widths and leaves no old file.

## Phasing

### Phase 1 - The contract

**Goal:** the plugin loads providers, asks them on upload, and stores what they return.

**Prerequisites:** Phase 1 of sub-asset-library.

**Exit gate:** the tests pass with two test providers, one with files and one with URLs.

### Phase 2 - `image-sharp` and rendering again

**Goal:** an uploaded image gets stored widths, and an editor can render them again.

**Prerequisites:** Phase 1, and the user's approval of `sharp`.

**Exit gate:** the user uploads a photo in a host, sees its widths, changes `images.sizes` and renders
again.

### Phase 3 - `image-cloudflare`

**Goal:** an image is served in widths by Cloudflare, with one stored file.

**Prerequisites:** Phase 1, and a zone to check on.

**Exit gate:** the URLs of an uploaded image open in a browser at their widths.

## Implementation Plan

### Phase 1

1. **P1.1 - The plan and the types**
   - **Outcome:** `AbstractImageProvider`, its types and `planImageFormats`, exported from the root.
   - **Areas:** `packages/media/src/lib/image-provider/`, `packages/media/src/lib/options/`.
   - **Changes:** take the first host's plan with `sizes` as an input. Add `images` to the options and
     their check.
   - **Verification:** the first host's unit tests of the plan, adapted, and tests of the options.

2. **P1.2 - The loader**
   - **Outcome:** the module registers its providers and finds the one that supports an image.
   - **Areas:** `packages/media/src/modules/media/loaders/image-providers.ts`, `service.ts`.
   - **Changes:** `moduleProviderLoader` with a prefix of the plugin. The service keeps the order of the
     options, which the loader does not promise, because it loads providers at once.
   - **Verification:** module tests with two test providers: the order, `supports`, and a wrong option
     that stops the start.

3. **P1.3 - Widths on upload**
   - **Outcome:** `uploadMediaAssetWorkflow` stores the widths a provider returns.
   - **Areas:** `packages/media/src/workflows/media/` (`steps/create-media-image-formats.ts`,
     `workflows/replace-media-asset-formats.ts`, `workflows/upload-media-asset.ts`).
   - **Changes:** after the row is created, one step asks the provider and catches its failure. Files go
     through `uploadFilesStep` under a second name. Then the rows are written with the asset's size.
   - **Verification:** step tests of both kinds of answer and of a failure, and an HTTP test with each
     test provider.

### Phase 2

The steps are written when the phase is next:

- **P2.1** - `sharp` and its provider.
- **P2.2** - the workflow and the route that render again.
- **P2.3** - the badges and the action on the screen.

### Phase 3

The steps are written when the phase is next:

- **P3.1** - a live answer of `format=json`, recorded in this spec.
- **P3.2** - the provider and its docs.

## Short Tracker

- `pending` - the user's review of this spec.
- `pending` - Phase 1 / P1.1, after Phase 1 of sub-asset-library.
