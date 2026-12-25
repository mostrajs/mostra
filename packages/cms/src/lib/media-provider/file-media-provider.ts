import type { IFileModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { isMimeTypeList } from "./utils/is-mime-type-list"
import { isPublicUrl } from "./utils/is-public-url"
import { formatPublicUrl, type PublicUrl } from "./utils/format-public-url"
import { AbstractMediaProvider } from "./admin-shared/abstract-media-provider"
import { MediaReference } from "../../shared/media/constants/media-reference"
import type { Media, MediaUpload } from "./admin-shared/types/media"
import { DEFAULT_MAX_FILE_SIZE } from "./constants/file-size"

/** The options of `FileMediaProvider`. */
export type FileMediaProviderOptions = {
  /** The largest upload, in bytes; 10 MB when left out. */
  maxFileSize?: number
  /** The MIME types an upload may have, exact or `type/*`; any type when left out. */
  mimeTypes?: string[]
  /**
   * Where the files are public, for URLs that never change: an `http` or `https` address the file key
   * is appended to, or a function that builds the URL from the key, encoded per segment. Left out, URLs
   * come from the file provider, on S3 signed URLs that expire.
   */
  publicUrl?: PublicUrl
}

/**
 * The plugin's media provider over Medusa's File Module, with no table of its own: a media field holds
 * the file's key, and a record is `{ id, url }`, its id the key. It cannot be searched, because the File
 * Module lists files only by key.
 *
 * With `publicUrl`, a URL is built from the key and never changes, with no call to the File Module.
 * Without it, URLs are the file provider's, as Medusa's own `retrieveFile` answers them: on S3, signed
 * URLs that expire and change on every read.
 */
export class FileMediaProvider extends AbstractMediaProvider<FileMediaProviderOptions> {
  static identifier = "file"
  static stores: MediaReference[] = [MediaReference.ID]

  /**
   * Checks that `maxFileSize`, when given, is a positive number, `mimeTypes` a list of MIME types, and
   * `publicUrl` an address or a function.
   *
   * @param options - The config's `media.provider.options`.
   * @throws When `maxFileSize` is not a positive number, `mimeTypes` is empty or holds anything but a
   * MIME type or a `type/*`, or `publicUrl` is neither a function nor an `http` or `https` address
   * without a query or a fragment.
   */
  static validateOptions(options: Record<string, unknown>): void {
    const { maxFileSize, mimeTypes, publicUrl } = options

    if (
      maxFileSize !== undefined &&
      (typeof maxFileSize !== "number" ||
        !Number.isFinite(maxFileSize) ||
        maxFileSize <= 0)
    ) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `${FileMediaProvider.identifier} media provider: "maxFileSize" must be a positive number of bytes`
      )
    }

    if (mimeTypes !== undefined && !isMimeTypeList(mimeTypes)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `${FileMediaProvider.identifier} media provider: "mimeTypes" must list MIME types, such as "image/png" or "image/*"`
      )
    }

    if (publicUrl !== undefined && !isPublicUrl(publicUrl)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `${FileMediaProvider.identifier} media provider: "publicUrl" must be an http or https address without a query or a fragment, or a function that takes the file key`
      )
    }
  }

  /** The options' `maxFileSize`, or 10 MB. */
  get maxFileSize(): number {
    return this.options.maxFileSize ?? DEFAULT_MAX_FILE_SIZE
  }

  /** The options' `mimeTypes`; any type when they give none. */
  get mimeTypes(): string[] | undefined {
    return this.options.mimeTypes
  }

  /**
   * Reads each file by its key. With `publicUrl`, builds each URL from its key and answers every key,
   * as nothing is read. Without it, asks the File Module, which checks one key at a time; a local file
   * provider throws for a missing file, so the keys are read apart and a missing one is left out, and a
   * provider that does not check, such as S3, answers every key.
   *
   * Takes no `by`: the registry refuses a field that stores URLs with this provider.
   *
   * @param keys - The file keys media fields hold.
   * @returns The files found.
   */
  async retrieve(keys: string[]): Promise<Media[]> {
    const { publicUrl } = this.options

    if (publicUrl) {
      return keys.map((key) => ({
        id: key,
        url: formatPublicUrl(publicUrl, key),
      }))
    }

    const fileModule = this.container.resolve<IFileModuleService>(Modules.FILE)

    const files = await Promise.all(
      keys.map(async (key) => {
        try {
          const { id, url } = await fileModule.retrieveFile(key)
          return { id, url }
        } catch (error) {
          // Told by Medusa's flag, as an error from another copy of its utils is no instance of this class.
          if (
            MedusaError.isMedusaError(error) &&
            error.type === MedusaError.Types.NOT_FOUND
          ) {
            return null
          }
          throw error
        }
      })
    )

    return files.filter((file): file is Media => file !== null)
  }

  /**
   * Stores a public file through the File Module, its content in base64 as Medusa's own upload route
   * sends it.
   *
   * @param file - The file the Admin uploaded.
   * @returns The File Module's key, with the URL `retrieve` answers for it under `publicUrl` or else the
   * File Module's, and the upload's name, type and size.
   */
  async upload(file: MediaUpload): Promise<Media> {
    const fileModule = this.container.resolve<IFileModuleService>(Modules.FILE)
    const { publicUrl } = this.options

    const { id, url } = await fileModule.createFiles({
      filename: file.filename,
      mimeType: file.mimeType,
      content: file.content.toString("base64"),
      access: "public",
    })

    return {
      id,
      url: publicUrl ? formatPublicUrl(publicUrl, id) : url,
      filename: file.filename,
      mime_type: file.mimeType,
      size: file.content.length,
    }
  }

  /**
   * Deletes a file through the File Module.
   *
   * @param media - The record `upload` answered.
   */
  async delete(media: Media): Promise<void> {
    const fileModule = this.container.resolve<IFileModuleService>(Modules.FILE)

    await fileModule.deleteFiles(media.id)
  }
}
