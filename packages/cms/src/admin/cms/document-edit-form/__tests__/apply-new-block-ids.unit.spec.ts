import { get, set, type UseFormReturn } from "react-hook-form"
import type { DocumentFormValues } from "../../common/types/document-form"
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
          { id: "step_1", mostra_block_type: "step", heading: "Boil" },
          {
            mostra_block_type: "step",
            heading: "Serve",
            tips: [{ mostra_block_type: "tip", text: "Warm the plate" }],
          },
        ],
        [
          { path: "sections.1", type: "step", id: "step_2" },
          { path: "sections.1.tips.0", type: "tip", id: "tip_1" },
        ]
      )
    ).toEqual([
      { id: "step_1", mostra_block_type: "step", heading: "Boil" },
      {
        id: "step_2",
        mostra_block_type: "step",
        heading: "Serve",
        tips: [
          { id: "tip_1", mostra_block_type: "tip", text: "Warm the plate" },
        ],
      },
    ])
  })

  it("leaves a block that has an id as it is", () => {
    const sections = [{ id: "step_1", mostra_block_type: "step" }]

    expect(
      applyTo(sections, [{ path: "sections.0", type: "step", id: "step_2" }])
    ).toEqual(sections)
  })

  it("leaves a block of another type as it is", () => {
    const sections = [{ mostra_block_type: "tip" }]

    expect(
      applyTo(sections, [{ path: "sections.0", type: "step", id: "step_1" }])
    ).toEqual(sections)
  })

  it("adds no block at a path that has none", () => {
    expect(
      applyTo([], [{ path: "sections.0", type: "step", id: "step_1" }])
    ).toEqual([])
  })
})
