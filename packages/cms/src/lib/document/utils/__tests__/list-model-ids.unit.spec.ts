import { listModelIds } from "../list-model-ids"

describe("listModelIds", () => {
  it("lists the ids of every model, model after model", () => {
    expect(
      listModelIds([
        { key: "testPost", ids: ["tpost_1"] },
        { key: "mostraArea", ids: ["area_1", "area_2"] },
      ])
    ).toEqual(["tpost_1", "area_1", "area_2"])
  })
})
