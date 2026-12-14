import { MedusaError, Modules } from "@medusajs/framework/utils"
import {
  FileMediaProvider,
  type FileMediaProviderOptions,
} from "../file-media-provider"
import { DEFAULT_MAX_FILE_SIZE } from "../constants/file-size"

/**
 * Builds a File Module stub whose files are the keys given, each served under `/static/`, as a local
 * file provider answers them.
 *
 * @param keys - The keys of the files that exist.
 * @returns The stub, with each method a mock.
 */
const buildFileModule = (keys: string[]) => ({
  retrieveFile: jest.fn(async (id: string) => {
    if (!keys.includes(id)) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `File with key ${id} not found`
      )
    }
    return { id, url: `http://localhost/static/${id}` }
  }),
  createFiles: jest.fn(async () => ({
    id: "photo-01.jpg",
    url: "http://localhost/static/photo-01.jpg",
  })),
  deleteFiles: jest.fn(async () => undefined),
})

/**
 * Builds a provider over a File Module stub.
 *
 * @param fileModule - The File Module the container resolves.
 * @param options - The provider's options.
 * @returns The provider.
 */
const buildProvider = (
  fileModule: ReturnType<typeof buildFileModule>,
  options: FileMediaProviderOptions = {}
) => {
  const container = {
    resolve: (name: string) => (name === Modules.FILE ? fileModule : undefined),
  }

  return new FileMediaProvider(container as never, options)
}

describe("FileMediaProvider", () => {
  it("stores ids only and cannot be searched", () => {
    expect(FileMediaProvider.stores).toEqual(["id"])
    expect(FileMediaProvider.prototype.list).toBeUndefined()
  })

  it("reads each key and leaves out one the File Module does not find", async () => {
    const fileModule = buildFileModule(["a.jpg", "b.pdf"])

    await expect(
      buildProvider(fileModule).retrieve(["a.jpg", "gone.jpg", "b.pdf"])
    ).resolves.toEqual([
      { id: "a.jpg", url: "http://localhost/static/a.jpg" },
      { id: "b.pdf", url: "http://localhost/static/b.pdf" },
    ])
    expect(fileModule.retrieveFile).toHaveBeenCalledTimes(3)
  })

  it("makes no call for no keys", async () => {
    const fileModule = buildFileModule([])

    await expect(buildProvider(fileModule).retrieve([])).resolves.toEqual([])
    expect(fileModule.retrieveFile).not.toHaveBeenCalled()
  })

  it("leaves out a missing file whose error comes from another copy of Medusa's utils", async () => {
    const fileModule = buildFileModule([])
    fileModule.retrieveFile.mockRejectedValueOnce(
      Object.assign(new Error("File with key a.jpg not found"), {
        __isMedusaError: true,
        type: MedusaError.Types.NOT_FOUND,
      })
    )

    await expect(
      buildProvider(fileModule).retrieve(["a.jpg"])
    ).resolves.toEqual([])
  })

  it("passes on an error other than a missing file", async () => {
    const fileModule = buildFileModule([])
    fileModule.retrieveFile.mockRejectedValueOnce(new Error("bucket down"))

    await expect(buildProvider(fileModule).retrieve(["a.jpg"])).rejects.toThrow(
      "bucket down"
    )
  })

  it("uploads a public file in base64 and answers it with the upload's name, type and size", async () => {
    const fileModule = buildFileModule([])
    const content = Buffer.from("image bytes")

    await expect(
      buildProvider(fileModule).upload({
        filename: "photo.jpg",
        mimeType: "image/jpeg",
        content,
      })
    ).resolves.toEqual({
      id: "photo-01.jpg",
      url: "http://localhost/static/photo-01.jpg",
      filename: "photo.jpg",
      mime_type: "image/jpeg",
      size: content.length,
    })
    expect(fileModule.createFiles).toHaveBeenCalledWith({
      filename: "photo.jpg",
      mimeType: "image/jpeg",
      content: content.toString("base64"),
      access: "public",
    })
  })

  it("builds each URL from publicUrl and the key, encoded per segment, with no File Module call", async () => {
    const fileModule = buildFileModule([])

    await expect(
      buildProvider(fileModule, {
        publicUrl: "https://cdn.example.com/",
      }).retrieve(["a.jpg", "team/our photo.jpg"])
    ).resolves.toEqual([
      { id: "a.jpg", url: "https://cdn.example.com/a.jpg" },
      {
        id: "team/our photo.jpg",
        url: "https://cdn.example.com/team/our%20photo.jpg",
      },
    ])
    expect(fileModule.retrieveFile).not.toHaveBeenCalled()
  })

  it("builds each URL with a publicUrl function", async () => {
    const fileModule = buildFileModule([])

    await expect(
      buildProvider(fileModule, {
        publicUrl: (key) => `https://images.example.com/w=800/${key}`,
      }).retrieve(["a.jpg"])
    ).resolves.toEqual([
      { id: "a.jpg", url: "https://images.example.com/w=800/a.jpg" },
    ])
    expect(fileModule.retrieveFile).not.toHaveBeenCalled()
  })

  it("answers an upload with the URL publicUrl builds", async () => {
    const fileModule = buildFileModule([])

    await expect(
      buildProvider(fileModule, {
        publicUrl: "https://cdn.example.com",
      }).upload({
        filename: "photo.jpg",
        mimeType: "image/jpeg",
        content: Buffer.from("image bytes"),
      })
    ).resolves.toMatchObject({
      id: "photo-01.jpg",
      url: "https://cdn.example.com/photo-01.jpg",
    })
  })

  it("deletes a file by its key", async () => {
    const fileModule = buildFileModule([])

    await buildProvider(fileModule).delete({
      id: "photo-01.jpg",
      url: "http://localhost/static/photo-01.jpg",
    })

    expect(fileModule.deleteFiles).toHaveBeenCalledWith("photo-01.jpg")
  })

  it("takes 10 MB as the upload limit unless the options give one", () => {
    const fileModule = buildFileModule([])

    expect(buildProvider(fileModule).maxFileSize).toBe(DEFAULT_MAX_FILE_SIZE)
    expect(DEFAULT_MAX_FILE_SIZE).toBe(10 * 1024 * 1024)
    expect(buildProvider(fileModule, { maxFileSize: 2048 }).maxFileSize).toBe(
      2048
    )
  })

  it("takes the options' mimeTypes, and any type without them", () => {
    const fileModule = buildFileModule([])

    expect(buildProvider(fileModule).mimeTypes).toBeUndefined()
    expect(
      buildProvider(fileModule, { mimeTypes: ["image/*", "application/pdf"] })
        .mimeTypes
    ).toEqual(["image/*", "application/pdf"])
  })

  it.each([[[]], ["image/png"], [["png"]], [["image/png", 3]]])(
    "refuses mimeTypes of %p",
    (mimeTypes) => {
      expect(() => FileMediaProvider.validateOptions({ mimeTypes })).toThrow(
        '"mimeTypes" must list MIME types'
      )
    }
  )

  it.each([0, -1, Number.POSITIVE_INFINITY, "10mb"])(
    "refuses a maxFileSize of %p",
    (maxFileSize) => {
      expect(() => FileMediaProvider.validateOptions({ maxFileSize })).toThrow(
        '"maxFileSize" must be a positive number of bytes'
      )
    }
  )

  it("accepts options without maxFileSize", () => {
    expect(() => FileMediaProvider.validateOptions({})).not.toThrow()
  })

  it("refuses a publicUrl that is neither an address nor a function", () => {
    expect(() =>
      FileMediaProvider.validateOptions({ publicUrl: "cdn.example.com" })
    ).toThrow('"publicUrl" must be an http or https address')
  })

  it("accepts a publicUrl address and a publicUrl function", () => {
    expect(() =>
      FileMediaProvider.validateOptions({
        publicUrl: "https://cdn.example.com",
      })
    ).not.toThrow()
    expect(() =>
      FileMediaProvider.validateOptions({
        publicUrl: (encodedKey: string) => encodedKey,
      })
    ).not.toThrow()
  })

  it.each([
    ["photo.png", "photo.png"],
    ["Photo #1.JPG", "photo-1.jpg"],
    ["Zdjęcie zespołu.png", "zdjecie-zespolu.png"],
    ["archive.tar.gz", "archive-tar.gz"],
    ["#?!.pdf", "file.pdf"],
    ["README", "readme"],
    [".env", "env"],
  ])("normalizes the filename %p to %p by default", (filename, normalized) => {
    const fileModule = buildFileModule([])

    expect(buildProvider(fileModule).normalizeFilename(filename)).toBe(
      normalized
    )
  })
})
