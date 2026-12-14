---
"@mostrajs/cms": patch
---

`FileMediaProvider` can answer media URLs that never change, and the plugin cleans the names of uploaded files.

**Behaviour changes - read before upgrading**
- The plugin cleans the name of every file it uploads, through the new `normalizeFilename` of the media provider: `Café photo #A.JPG` is stored as `cafe-photo-a.jpg`, so a file key holds no space, `#` or `?`. Files you uploaded before keep their keys. To keep names as they are, override `normalizeFilename` in your provider and return the name it receives.

**Features**
- `publicUrl`, an option of `FileMediaProvider`: the address your files are public under, or a function of the encoded file key. With it, a media field's URL is built from its file key and stays the same on every read, so a storefront can cache it. Without it, the URL comes from the file provider, which on S3 is a signed URL that expires.

```ts
media: {
  provider: {
    resolve: FileMediaProvider,
    options: { publicUrl: "https://cdn.example.com" },
  },
}
```
