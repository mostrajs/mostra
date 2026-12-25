import { buildPreparedContent } from "../build-prepared-content"

describe("buildPreparedContent", () => {
  it("puts each area beside the values, without the authorship", () => {
    const prepared = {
      field_values: { title: "Soup", notes: null },
      areas: { content: [{ mostra_block_type: "text", text: "Simmer" }] },
      mostra_updated_by: "user_1",
    }

    expect(buildPreparedContent(prepared)).toEqual({
      title: "Soup",
      notes: null,
      content: [{ mostra_block_type: "text", text: "Simmer" }],
    })
  })

  it("is the values alone when the body holds no area", () => {
    expect(
      buildPreparedContent({ field_values: { title: "Soup" }, areas: {} })
    ).toEqual({ title: "Soup" })
  })
})
