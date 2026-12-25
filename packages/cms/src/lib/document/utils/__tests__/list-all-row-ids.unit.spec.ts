import { listAllRowIds } from "../list-all-row-ids"

describe("listAllRowIds", () => {
  it("lists the ids of every model, model after model", () => {
    expect(
      listAllRowIds([
        { serviceKey: "testPost", ids: ["tpost_1"] },
        { serviceKey: "mostraArea", ids: ["area_1", "area_2"] },
      ])
    ).toEqual(["tpost_1", "area_1", "area_2"])
  })
})
