import { UploadRejection } from "../../constants/upload-rejection"
import { splitChosenFiles } from "../split-chosen-files"

const PNG = { type: "image/png", size: 10 }
const GIF = { type: "image/gif", size: 10 }
const LARGE_PNG = { type: "image/png", size: 101 }

describe("splitChosenFiles", () => {
  it("keeps the accepted files in their order, and gives each reason once", () => {
    const smallPng = { type: "image/png", size: 1 }

    expect(
      splitChosenFiles([PNG, GIF, LARGE_PNG, GIF, smallPng], ["image/png"], 100)
    ).toEqual({
      acceptedFiles: [PNG, smallPng],
      rejections: [UploadRejection.TYPE, UploadRejection.SIZE],
    })
  })

  it("gives nothing for no files, as when the dialog is closed", () => {
    expect(splitChosenFiles([], ["image/png"], 100)).toEqual({
      acceptedFiles: [],
      rejections: [],
    })
  })
})
