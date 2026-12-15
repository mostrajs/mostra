import { buildCreatePayload } from "../config"

describe("buildCreatePayload", () => {
  it("leaves out the fields left empty, so their columns keep their defaults", () => {
    expect(
      buildCreatePayload({ title: "Help", summary: null, vegan: false })
    ).toEqual({ title: "Help", vegan: false })
  })

  it("keeps every area it gets, an empty one included", () => {
    expect(
      buildCreatePayload({
        title: "Help",
        questions: [{ mostra_block_type: "tip", text: "Ships in two days" }],
        sidebar: [],
      })
    ).toEqual({
      title: "Help",
      questions: [{ mostra_block_type: "tip", text: "Ships in two days" }],
      sidebar: [],
    })
  })
})
