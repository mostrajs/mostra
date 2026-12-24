import { listAllRowIds } from "../list-all-row-ids"

describe("listAllRowIds", () => {
  it("lists the ids of every model, model after model", () => {
    expect(
      listAllRowIds([
        { key: "testPost", ids: ["tpost_1"] },
        { key: "mostraArea", ids: ["area_1", "area_2"] },
      ])
    ).toEqual(["tpost_1", "area_1", "area_2"])
  })
})
