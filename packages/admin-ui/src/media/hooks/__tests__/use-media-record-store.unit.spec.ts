import { useMediaRecordStore } from "../use-media-record-store"
import { isPendingMediaValue } from "../../../shared/media/pending-media-value"
import type { MediaRecord } from "../../types/media-record"
import { renderHook } from "./utils/render-hook"

const COVER: MediaRecord = {
  id: "cover-1",
  url: "/static/cover.png",
  filename: "cover.png",
}

/**
 * Builds the store of a form.
 *
 * @param initialRecords - The records the form opens with.
 * @returns The store.
 */
const buildStore = (initialRecords: MediaRecord[] = []) =>
  renderHook(() => useMediaRecordStore(initialRecords))

/**
 * Builds a file an editor chose.
 *
 * @param name - Its name.
 * @returns The file, a PNG.
 */
const buildFile = (name: string) =>
  new File(["content"], name, { type: "image/png" })

describe("useMediaRecordStore", () => {
  it("finds a record by its id and by its URL, each only for a field that stores it", () => {
    const store = buildStore([COVER])

    expect(store.find("id", COVER.id)).toBe(COVER)
    expect(store.find("url", COVER.url)).toBe(COVER)
    expect(store.find("id", COVER.url)).toBeUndefined()
    expect(store.find("url", COVER.id)).toBeUndefined()
  })

  it("finds a record added after the form opened", () => {
    const store = buildStore()

    store.add(COVER)

    expect(store.find("id", COVER.id)).toBe(COVER)
  })

  it("previews a chosen file under a value of its own", () => {
    const store = buildStore()
    const file = buildFile("dough.png")

    const preview = store.addPending(file, "url")

    expect(isPendingMediaValue(preview.id)).toBe(true)
    expect(preview).toMatchObject({
      url: expect.stringMatching(/^blob:/),
      filename: "dough.png",
      mime_type: "image/png",
      size: file.size,
    })
    expect(store.find("url", preview.id)).toBe(preview)
    expect(store.findPending(preview.id)).toEqual({
      file,
      reference: "url",
      preview,
    })
  })

  it("forgets an uploaded file and releases its preview, and keeps the other chosen files", () => {
    const revokeObjectURL = jest.spyOn(URL, "revokeObjectURL")
    const store = buildStore()
    const uploaded = store.addPending(buildFile("a.png"), "id")
    const waiting = store.addPending(buildFile("b.png"), "id")

    store.dropPending(uploaded.id)

    expect(store.findPending(uploaded.id)).toBeUndefined()
    expect(store.find("id", uploaded.id)).toBeUndefined()
    expect(store.findPending(waiting.id)?.file.name).toBe("b.png")
    expect(revokeObjectURL.mock.calls).toEqual([[uploaded.url]])

    revokeObjectURL.mockRestore()
  })

  it("has no chosen file for a stored value", () => {
    expect(buildStore([COVER]).findPending(COVER.id)).toBeUndefined()
  })
})
