import { get, set, type UseFormReturn } from "react-hook-form"
import type { DocumentFormValues } from "../../../types/document-form"
import { applyNewBlockIds } from "../apply-new-block-ids"
import type { NewBlockId } from "../list-new-block-ids"

/**
 * Gives the ids of an answer to a form.
 *
 * @param sections - The blocks the form has.
 * @param newIds - The ids.
 * @returns The form's blocks after it.
 */
const applyTo = (
  sections: Record<string, unknown>[],
  newIds: NewBlockId[]
): unknown => {
  const values = { document: { sections: structuredClone(sections) } }
  const form = {
    getValues: (path: string) => get(values, path),
    setValue: (path: string, value: unknown) => set(values, path, value),
  } as unknown as UseFormReturn<DocumentFormValues>

  applyNewBlockIds(form, newIds)

  return values.document.sections
}

describe("applyNewBlockIds", () => {
  it("gives each new block its id at any depth, and keeps its values", () => {
    expect(
      applyTo(
        [
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Intro" },
          {
            mostra_block_type: "card_grid",
            title: "Features",
            items: [{ mostra_block_type: "card", title: "Fast delivery" }],
          },
        ],
        [
          { path: "sections.1", type: "card_grid", id: "tcgrid_2" },
          { path: "sections.1.items.0", type: "card", id: "tcard_1" },
        ]
      )
    ).toEqual([
      { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Intro" },
      {
        id: "tcgrid_2",
        mostra_block_type: "card_grid",
        title: "Features",
        items: [
          { id: "tcard_1", mostra_block_type: "card", title: "Fast delivery" },
        ],
      },
    ])
  })

  it("leaves a block that has an id as it is", () => {
    const sections = [{ id: "tcgrid_1", mostra_block_type: "card_grid" }]

    expect(
      applyTo(sections, [
        { path: "sections.0", type: "card_grid", id: "tcgrid_2" },
      ])
    ).toEqual(sections)
  })

  it("leaves a block of another type as it is", () => {
    const sections = [{ mostra_block_type: "card" }]

    expect(
      applyTo(sections, [
        { path: "sections.0", type: "card_grid", id: "tcgrid_1" },
      ])
    ).toEqual(sections)
  })

  it("adds no block at a path that has none", () => {
    expect(
      applyTo([], [{ path: "sections.0", type: "card_grid", id: "tcgrid_1" }])
    ).toEqual([])
  })
})
