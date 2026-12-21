import { isStoredBlock } from "../is-stored-block"

const stored = { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Boil" }

describe("isStoredBlock", () => {
  it("tells a block with the id and the type of the stored one, whatever its values", () => {
    expect(
      isStoredBlock(
        { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Simmer" },
        stored
      )
    ).toBe(true)
  })

  it("tells no block with another id, or with another type", () => {
    expect(
      isStoredBlock({ id: "tcgrid_2", mostra_block_type: "card_grid" }, stored)
    ).toBe(false)
    expect(
      isStoredBlock({ id: "tcgrid_1", mostra_block_type: "card" }, stored)
    ).toBe(false)
  })

  it("tells no block without an id, even beside a stored one without it", () => {
    const block = { mostra_block_type: "card_grid" }

    expect(isStoredBlock(block, stored)).toBe(false)
    expect(isStoredBlock(block, block)).toBe(false)
  })
})
