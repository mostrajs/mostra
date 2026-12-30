import { UploadRejection } from "../../constants/upload-rejection"
import { validateUploadFile } from "../validate-upload-file"

describe("validateUploadFile", () => {
  const accept = ["image/png", "application/pdf"]

  it("accepts a file of an accepted type within the limit", () => {
    expect(
      validateUploadFile({ type: "image/png", size: 100 }, accept, 100)
    ).toEqual({ accepted: true })
  })

  it("refuses a type the field does not accept", () => {
    expect(
      validateUploadFile({ type: "image/jpeg", size: 1 }, accept, 100)
    ).toEqual({ accepted: false, reason: UploadRejection.TYPE })
  })

  it("accepts every subtype of a wildcard, and refuses another type", () => {
    expect(
      validateUploadFile({ type: "image/gif", size: 1 }, ["image/*"], 100)
    ).toEqual({ accepted: true })
    expect(
      validateUploadFile({ type: "application/pdf", size: 1 }, ["image/*"], 100)
    ).toEqual({ accepted: false, reason: UploadRejection.TYPE })
  })

  it("accepts any type, an unknown one too, when the field lists none", () => {
    for (const type of ["image/png", "application/zip", ""]) {
      expect(validateUploadFile({ type, size: 100 }, [], 100)).toEqual({
        accepted: true,
      })
    }
    expect(validateUploadFile({ type: "", size: 101 }, [], 100)).toEqual({
      accepted: false,
      reason: UploadRejection.SIZE,
    })
  })

  it("refuses a file over the limit", () => {
    expect(
      validateUploadFile({ type: "application/pdf", size: 101 }, accept, 100)
    ).toEqual({ accepted: false, reason: UploadRejection.SIZE })
  })
})
