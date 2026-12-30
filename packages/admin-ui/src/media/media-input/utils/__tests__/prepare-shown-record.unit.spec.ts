import { prepareShownRecord } from "../prepare-shown-record"

const COVER = { id: "cover-1", url: "/static/cover.png" }

describe("prepareShownRecord", () => {
  it("gives the record the form has", () => {
    expect(prepareShownRecord(() => COVER, "id", "cover-1")).toBe(COVER)
  })

  it("makes a record of a value the form has no record of, with a URL only for a stored URL", () => {
    expect(prepareShownRecord(() => undefined, "url", "/a.png")).toEqual({
      id: "/a.png",
      url: "/a.png",
      filename: "/a.png",
    })
    expect(prepareShownRecord(() => undefined, "id", "file-1")).toEqual({
      id: "file-1",
      url: "",
      filename: "file-1",
    })
  })
})
