import { callFileHandler } from "../call-file-handler"

const FILES = [{ name: "a.png" }, { name: "b.png" }] as File[]

describe("callFileHandler", () => {
  it("gives every file to onFiles, and none to onFile", () => {
    const onFile = jest.fn()
    const onFiles = jest.fn()

    callFileHandler(FILES, { onFile, onFiles })

    expect(onFiles).toHaveBeenCalledWith(FILES)
    expect(onFile).not.toHaveBeenCalled()
  })

  it("gives the first file to onFile", () => {
    const onFile = jest.fn()

    callFileHandler(FILES, { onFile })

    expect(onFile).toHaveBeenCalledTimes(1)
    expect(onFile).toHaveBeenCalledWith(FILES[0])
  })
})
