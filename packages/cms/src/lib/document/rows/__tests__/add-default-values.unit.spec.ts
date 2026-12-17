import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { addDefaultValues } from "../add-default-values"

/**
 * Adds the defaults to a recipe whose steps start with the heading "Next".
 *
 * @param document - The submitted document.
 * @param stored - The stored document, for an edit.
 * @returns The document with the values added.
 */
const addRecipeDefaults = (
  document: Record<string, unknown>,
  stored?: Record<string, unknown>
) => {
  const config = buildTestConfig()
  const step = config.blocks!.find(({ slug }) => slug === "step")!
  step.fields!.heading = {
    type: "text",
    label: "Heading",
    defaultValue: "Next",
  }
  const registry = prepareRegistry(config)

  return addDefaultValues(
    registry,
    registry.collections.recipe,
    document,
    stored
  )
}

describe("addDefaultValues", () => {
  it("fills a new document, and leaves out an area the body does not hold", () => {
    const document = addRecipeDefaults({ notes: "Simmer" })

    expect(document).toMatchObject({
      notes: "Simmer",
      difficulty: "easy",
      vegan: false,
      title: null,
    })
    expect(document).not.toHaveProperty("sections")
  })

  it("fills a new block at any depth of a new document", () => {
    const { sections } = addRecipeDefaults({
      sections: [
        {
          mostra_block_type: "step",
          heading: null,
          tips: [{ mostra_block_type: "step" }],
        },
      ],
    })

    expect(sections).toEqual([
      {
        mostra_block_type: "step",
        heading: null,
        tips: [{ mostra_block_type: "step", heading: "Next" }],
      },
    ])
  })

  it("fills only the new blocks of a stored document, a changed type and an unknown id included", () => {
    const stored = {
      id: "trec_1",
      sections: [
        { id: "tstep_1", mostra_block_type: "step", heading: "Chop" },
        { id: "tcall_1", mostra_block_type: "callout", body: null },
      ],
    }

    expect(
      addRecipeDefaults(
        {
          sections: [
            { id: "tstep_1", mostra_block_type: "step" },
            { mostra_block_type: "step" },
            { id: "tcall_1", mostra_block_type: "step" },
            { id: "tstep_9", mostra_block_type: "step" },
          ],
        },
        stored
      )
    ).toEqual({
      sections: [
        { id: "tstep_1", mostra_block_type: "step" },
        { mostra_block_type: "step", heading: "Next" },
        { id: "tcall_1", mostra_block_type: "step", heading: "Next" },
        { id: "tstep_9", mostra_block_type: "step", heading: "Next" },
      ],
    })
  })

  it("leaves a block its area does not allow, an unknown type and a broken area as sent", () => {
    const sections = [
      { id: "ttip_1", mostra_block_type: "tip" },
      { mostra_block_type: "nope" },
      "step",
    ]

    expect(addRecipeDefaults({ sections }).sections).toEqual(sections)
    expect(addRecipeDefaults({ sections: "none" }).sections).toBe("none")
  })
})
