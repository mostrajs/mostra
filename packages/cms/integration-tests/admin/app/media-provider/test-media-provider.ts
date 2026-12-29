import { matchesMimeType } from "@mostrajs/admin-ui/shared"
import { FileMediaProvider } from "../../../../src/lib/media-provider/file-media-provider"
import type {
  Media,
  MediaUpload,
} from "../../../../src/lib/media-provider/admin-shared/types/media"
import type {
  MediaList,
  MediaListQuery,
} from "../../../../src/lib/media-provider/admin-shared/types/media-list"

/** The records of the files uploaded since the app started, the newest first. The CMS makes a provider per step. */
const uploadedMedia: Media[] = []

/**
 * The media provider of the browser tests: the plugin's own over the File Module, with a search, so the Admin
 * offers its library. The search covers the files uploaded since the app started, as the File Module cannot
 * list its files.
 */
export class TestMediaProvider extends FileMediaProvider {
  /**
   * Stores a file and keeps its record for the search.
   *
   * @param file - The file the Admin uploaded.
   * @returns Its record.
   */
  async upload(file: MediaUpload): Promise<Media> {
    const media = await super.upload(file)

    uploadedMedia.unshift(media)

    return media
  }

  /**
   * Searches the uploaded files by a part of their name.
   *
   * @param query - The search text, MIME types and page.
   * @returns The page of records and how many match.
   */
  async list({
    q = "",
    mime_type: mimeTypes,
    limit,
    offset,
  }: MediaListQuery): Promise<MediaList> {
    const matchingMedia = uploadedMedia.filter(
      ({ filename = "", mime_type: mimeType = "" }) =>
        filename.includes(q) &&
        (!mimeTypes || matchesMimeType(mimeType, mimeTypes))
    )

    return {
      media: matchingMedia.slice(offset, offset + limit),
      count: matchingMedia.length,
    }
  }
}
