import { buildPendingMediaValue } from "../../../shared/media/pending-media-value"
import { uploadPendingMedia } from "../upload-pending-media"

const FILE_A = buildPendingMediaValue()
const FILE_B = buildPendingMediaValue()
const FILE_C = buildPendingMediaValue()
const FILE_D = buildPendingMediaValue()

const UPLOAD_ERROR = new Error("upload failed")

/**
 * Builds an upload that answers a stored key for each chosen file, and fails for the values given.
 *
 * @param failing - The values whose upload fails.
 * @returns The upload, a mock.
 */
const buildUpload = (failing: string[] = []) =>
  jest.fn(async (value: string) => {
    if (failing.includes(value)) {
      throw UPLOAD_ERROR
    }
    return `key-of-${value}`
  })

describe("uploadPendingMedia", () => {
  it("puts each uploaded file's stored value in place, in fields, lists and blocks at any depth", async () => {
    const upload = buildUpload()
    const created = new Date("2026-11-11")

    const result = await uploadPendingMedia(
      {
        title: "Soup",
        cover: FILE_A,
        gallery: ["kept.png", FILE_B],
        cooked_at: created,
        sections: [
          { mostra_block_type: "hero", image: FILE_C },
          {
            mostra_block_type: "grid",
            items: [
              { content: [{ mostra_block_type: "hero", image: FILE_D }] },
            ],
          },
        ],
      },
      upload
    )

    expect(result.documentValues).toEqual({
      title: "Soup",
      cover: `key-of-${FILE_A}`,
      gallery: ["kept.png", `key-of-${FILE_B}`],
      cooked_at: created,
      sections: [
        { mostra_block_type: "hero", image: `key-of-${FILE_C}` },
        {
          mostra_block_type: "grid",
          items: [
            {
              content: [
                { mostra_block_type: "hero", image: `key-of-${FILE_D}` },
              ],
            },
          ],
        },
      ],
    })
    expect(result.uploaded).toEqual([
      { path: "cover", value: `key-of-${FILE_A}` },
      { path: "gallery", value: ["kept.png", `key-of-${FILE_B}`] },
      { path: "sections.0.image", value: `key-of-${FILE_C}` },
      {
        path: "sections.1.items.0.content.0.image",
        value: `key-of-${FILE_D}`,
      },
    ])
    expect(result.failed).toEqual([])
    expect(upload).toHaveBeenCalledTimes(4)
  })

  it("keeps a failed file's value and reports its field with the error, and uploads the others all the same", async () => {
    const result = await uploadPendingMedia(
      { cover: FILE_A, gallery: [FILE_B, FILE_C] },
      buildUpload([FILE_A, FILE_C])
    )

    expect(result.documentValues).toEqual({
      cover: FILE_A,
      gallery: [`key-of-${FILE_B}`, FILE_C],
    })
    expect(result.uploaded).toEqual([
      { path: "gallery", value: [`key-of-${FILE_B}`, FILE_C] },
    ])
    expect(result.failed).toEqual([
      { path: "cover", files: [{ value: FILE_A, error: UPLOAD_ERROR }] },
      { path: "gallery", files: [{ value: FILE_C, error: UPLOAD_ERROR }] },
    ])
  })

  it("uploads nothing and changes nothing without chosen files", async () => {
    const upload = buildUpload()
    const values = { cover: "cover.png", gallery: ["a.png"], sections: [] }

    const result = await uploadPendingMedia(values, upload)

    expect(result).toEqual({ documentValues: values, uploaded: [], failed: [] })
    expect(upload).not.toHaveBeenCalled()
  })

  it("leaves a typed text that starts like a chosen file's value as it is", async () => {
    const upload = buildUpload()
    const values = {
      title: "pending: legal review",
      keywords: ["pending:", "pending:a"],
    }

    const result = await uploadPendingMedia(values, upload)

    expect(result).toEqual({ documentValues: values, uploaded: [], failed: [] })
    expect(upload).not.toHaveBeenCalled()
  })
})
