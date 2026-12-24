import { listModeSchemas } from "../list-mode-schemas"

describe("listModeSchemas", () => {
  it("lists the save schema, then the publish schema, at a publish", () => {
    expect(
      listModeSchemas("publish", { save: "save", publish: "publish" })
    ).toEqual(["save", "publish"])
  })

  it("lists the save schema alone at a save", () => {
    expect(
      listModeSchemas("shape", { save: "save", publish: "publish" })
    ).toEqual(["save"])
  })

  it("leaves out a schema the config does not give", () => {
    expect(listModeSchemas("publish", { publish: "publish" })).toEqual([
      "publish",
    ])
    expect(listModeSchemas("publish", undefined)).toEqual([])
  })
})
