import { isStoredBlock } from "../is-stored-block"

const stored = { id: "tstep_1", mostra_block_type: "step", title: "Boil" }

describe("isStoredBlock", () => {
  it("tells a block with the id and the type of the stored one, whatever its values", () => {
    expect(
      isStoredBlock(
        { id: "tstep_1", mostra_block_type: "step", title: "Simmer" },
        stored
      )
    ).toBe(true)
  })

  it("tells no block with another id, or with another type", () => {
    expect(
      isStoredBlock({ id: "tstep_2", mostra_block_type: "step" }, stored)
    ).toBe(false)
    expect(
      isStoredBlock({ id: "tstep_1", mostra_block_type: "tip" }, stored)
    ).toBe(false)
  })

  it("tells no block without an id, even beside a stored one without it", () => {
    const block = { mostra_block_type: "step" }

    expect(isStoredBlock(block, stored)).toBe(false)
    expect(isStoredBlock(block, block)).toBe(false)
  })
})
