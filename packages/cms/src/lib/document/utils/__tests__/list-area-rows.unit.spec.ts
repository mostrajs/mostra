import { listAreaRows } from "../list-area-rows"

describe("listAreaRows", () => {
  it("lists the area rows of a document, a block's included", () => {
    const rows = [
      { id: "tsec_1", mostra_name: "sections", mostra_parent_id: null },
      { id: "tsec_2", mostra_name: "tips", mostra_parent_id: "tstep_1" },
    ]

    expect(listAreaRows({ id: "trec_1", mostra_areas: rows })).toEqual(rows)
  })

  it("lists none for a document read without areas and for a new one", () => {
    expect(listAreaRows({ id: "trec_1" })).toEqual([])
    expect(listAreaRows(undefined)).toEqual([])
  })
})
