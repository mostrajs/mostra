import { listModeSchemas } from "../list-mode-schemas"
import { DocumentSchemaMode } from "../../../constants/document-schema-mode"

describe("listModeSchemas", () => {
  it("lists the save schema, then the publish schema, at a publish", () => {
    expect(
      listModeSchemas(DocumentSchemaMode.PUBLISH, {
        save: "save",
        publish: "publish",
      })
    ).toEqual(["save", "publish"])
  })

  it("lists the save schema alone at a save", () => {
    expect(
      listModeSchemas(DocumentSchemaMode.SHAPE, {
        save: "save",
        publish: "publish",
      })
    ).toEqual(["save"])
  })

  it("leaves out a schema the config does not give", () => {
    expect(
      listModeSchemas(DocumentSchemaMode.PUBLISH, { publish: "publish" })
    ).toEqual(["publish"])
    expect(listModeSchemas(DocumentSchemaMode.PUBLISH, undefined)).toEqual([])
  })
})
