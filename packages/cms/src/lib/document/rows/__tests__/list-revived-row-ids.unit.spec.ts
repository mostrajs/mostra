import { listRevivedRowIds } from "../list-revived-row-ids"

const LIVE = [
  { serviceKey: "TestPost", ids: ["tpost_1"] },
  { serviceKey: "TestArea", ids: ["tarea_1"] },
  { serviceKey: "TestCardGrid", ids: ["tcgrid_1"] },
  { serviceKey: "TestImageText", ids: [] },
]

describe("listRevivedRowIds", () => {
  it("finds the restored rows that were not live, per model", () => {
    const revived = listRevivedRowIds(
      {
        test_post_id: ["tpost_1"],
        test_area_id: ["tarea_1"],
        test_card_grid_id: ["tcgrid_1", "tcgrid_old"],
        test_image_text_id: ["timgtx_old"],
      },
      LIVE
    )

    expect(revived).toEqual([
      { serviceKey: "TestCardGrid", ids: ["tcgrid_old"] },
      { serviceKey: "TestImageText", ids: ["timgtx_old"] },
    ])
  })

  it("leaves out the rows of a model the live rows do not list", () => {
    expect(listRevivedRowIds({ test_card_id: ["tcard_1"] }, LIVE)).toEqual([])
  })

  it("finds nothing when the restore brought back only live rows", () => {
    expect(listRevivedRowIds({ test_post_id: ["tpost_1"] }, LIVE)).toEqual([])
  })
})
