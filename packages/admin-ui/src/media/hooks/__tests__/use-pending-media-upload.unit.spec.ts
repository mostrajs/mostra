import type { UseFormReturn } from "react-hook-form"
import type { MediaRecord } from "../../types/media-record"
import type { MediaReference } from "../../types/media-reference"
import { useMediaRecordStore } from "../use-media-record-store"
import { usePendingMediaUpload } from "../use-pending-media-upload"
import { renderHook } from "./utils/render-hook"

// Writes a text as its key and its values, so a test reads which message a field gets.
jest.mock(
  "../../../manager-form-fields/hooks/use-manager-form-fields-translation",
  () => ({
    useManagerFormFieldsTranslation: () => ({
      t: (key: string, values: object) => `${key} ${JSON.stringify(values)}`,
    }),
  })
)

type TestValues = { document: Record<string, unknown> }

/**
 * Uploads a file as a media source does, and refuses a PDF, or fails without a message for a GIF.
 *
 * @param file - The file.
 * @returns Its record.
 */
const uploadFile = async (file: File): Promise<MediaRecord> => {
  if (file.name.endsWith(".pdf")) {
    throw new Error('The file type "application/pdf" is not allowed')
  }

  if (file.name.endsWith(".gif")) {
    throw new Error()
  }

  return { id: `id-of-${file.name}`, url: `/static/${file.name}` }
}

/**
 * Sets up a form's upload over a store of its own.
 *
 * @returns The upload, its mocks, the store, and a function that chooses a file.
 */
const buildUpload = () => {
  const form = { setValue: jest.fn(), setError: jest.fn() }
  const upload = jest.fn(uploadFile)
  const { records, uploadPending } = renderHook(() => {
    const store = useMediaRecordStore([])

    return {
      records: store,
      ...usePendingMediaUpload({
        form: form as unknown as UseFormReturn<TestValues>,
        basePath: "document",
        records: store,
        upload,
      }),
    }
  })

  /**
   * Chooses a file in a field.
   *
   * @param name - The file's name.
   * @param reference - What the field stores.
   * @returns The value the field holds.
   */
  const chooseFile = (name: string, reference: MediaReference = "id") =>
    records.addPending(new File(["content"], name), reference).id

  return { form, upload, records, uploadPending, chooseFile }
}

describe("usePendingMediaUpload", () => {
  it("puts what each field stores into the form and the answer, and keeps the records", async () => {
    const { form, records, uploadPending, chooseFile } = buildUpload()
    const cover = chooseFile("cover.png")
    const banner = chooseFile("banner.png", "url")

    const uploadedValues = await uploadPending({ title: "Soup", cover, banner })

    expect(uploadedValues).toEqual({
      title: "Soup",
      cover: "id-of-cover.png",
      banner: "/static/banner.png",
    })
    expect(form.setValue.mock.calls).toEqual([
      ["document.cover", "id-of-cover.png", { shouldDirty: true }],
      ["document.banner", "/static/banner.png", { shouldDirty: true }],
    ])
    expect(form.setError).not.toHaveBeenCalled()
    expect(records.find("id", "id-of-cover.png")?.url).toBe("/static/cover.png")
    expect(records.findPending(cover)).toBeUndefined()
  })

  it("names every refused file of a list with its reason, and answers no values", async () => {
    const { form, uploadPending, chooseFile } = buildUpload()
    const gallery = [
      chooseFile("menu.pdf"),
      chooseFile("a.png"),
      chooseFile("spin.gif"),
    ]

    expect(await uploadPending({ gallery })).toBeUndefined()
    expect(form.setError.mock.calls).toEqual([
      [
        "document.gallery",
        {
          type: "upload",
          message:
            'media.picker.uploadRefused {"name":"menu.pdf","reason":"The file type \\"application/pdf\\" is not allowed."} ' +
            'media.picker.uploadFailed {"name":"spin.gif"}',
        },
        { shouldFocus: true },
      ],
    ])
  })

  it("keeps a chosen file until its field has the new value", async () => {
    const { form, records, uploadPending, chooseFile } = buildUpload()
    const cover = chooseFile("cover.png")
    const heldNames: (string | undefined)[] = []
    form.setValue.mockImplementation(() =>
      heldNames.push(records.find("id", cover)?.filename)
    )

    await uploadPending({ cover })

    expect(heldNames).toEqual(["cover.png"])
    expect(records.findPending(cover)).toBeUndefined()
  })

  it("gives the focus to the first field that failed", async () => {
    const { form, uploadPending, chooseFile } = buildUpload()

    await uploadPending({
      cover: chooseFile("menu.pdf"),
      banner: chooseFile("spin.gif"),
    })

    expect(
      form.setError.mock.calls.map(([path, , options]) => [path, options])
    ).toEqual([
      ["document.cover", { shouldFocus: true }],
      ["document.banner", { shouldFocus: false }],
    ])
  })

  it("uploads only the failed file again, with the values the form holds after the first try", async () => {
    const { form, upload, uploadPending, chooseFile } = buildUpload()
    const gallery = [chooseFile("a.png"), chooseFile("b.png")]
    upload.mockImplementationOnce(uploadFile)
    upload.mockRejectedValueOnce(new Error("Failed to fetch"))

    await uploadPending({ gallery })
    const [[, heldGallery]] = form.setValue.mock.calls
    upload.mockClear()

    expect(await uploadPending({ gallery: heldGallery })).toEqual({
      gallery: ["id-of-a.png", "id-of-b.png"],
    })
    expect(upload.mock.calls.map(([file]) => file.name)).toEqual(["b.png"])
  })
})
