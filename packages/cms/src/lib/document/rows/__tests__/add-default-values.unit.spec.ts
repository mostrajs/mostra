import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { addDefaultValues } from "../add-default-values"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Adds the defaults to a post whose card grids start with the title "Next".
 *
 * @param document - The submitted document.
 * @param stored - The stored document, for an edit.
 * @returns The document with the values added.
 */
const addPostDefaults = (
  document: Record<string, unknown>,
  stored?: Record<string, unknown>
) => {
  const config = buildTestConfig()
  const cardGrid = config.blocks!.find(({ slug }) => slug === "card_grid")!
  cardGrid.fields!.title = {
    type: FieldType.TEXT,
    label: "Title",
    defaultValue: "Next",
  }
  const registry = prepareRegistry(config)

  return addDefaultValues(registry, registry.collections.post, document, stored)
}

describe("addDefaultValues", () => {
  it("fills a new document, and leaves out an area the body does not hold", () => {
    const document = addPostDefaults({ notes: "Simmer" })

    expect(document).toMatchObject({
      notes: "Simmer",
      layout: "standard",
      featured: false,
      title: null,
    })
    expect(document).not.toHaveProperty("sections")
  })

  it("fills a new block at any depth of a new document", () => {
    const { sections } = addPostDefaults({
      sections: [
        {
          mostra_block_type: "card_grid",
          title: null,
          items: [{ mostra_block_type: "card_grid" }],
        },
      ],
    })

    expect(sections).toEqual([
      {
        mostra_block_type: "card_grid",
        title: null,
        items: [{ mostra_block_type: "card_grid", title: "Next" }],
      },
    ])
  })

  it("fills only the new blocks of a stored document, a changed type and an unknown id included", () => {
    const stored = {
      id: "tpost_1",
      sections: [
        { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
        { id: "timgtx_1", mostra_block_type: "image_text", body: null },
      ],
    }

    expect(
      addPostDefaults(
        {
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid" },
            { mostra_block_type: "card_grid" },
            { id: "timgtx_1", mostra_block_type: "card_grid" },
            { id: "tcgrid_9", mostra_block_type: "card_grid" },
          ],
        },
        stored
      )
    ).toEqual({
      sections: [
        { id: "tcgrid_1", mostra_block_type: "card_grid" },
        { mostra_block_type: "card_grid", title: "Next" },
        { id: "timgtx_1", mostra_block_type: "card_grid", title: "Next" },
        { id: "tcgrid_9", mostra_block_type: "card_grid", title: "Next" },
      ],
    })
  })

  it("leaves a block its area does not allow, an unknown type and a broken area as sent", () => {
    const sections = [
      { id: "tcard_1", mostra_block_type: "card" },
      { mostra_block_type: "nope" },
      "card_grid",
    ]

    expect(addPostDefaults({ sections }).sections).toEqual(sections)
    expect(addPostDefaults({ sections: "none" }).sections).toBe("none")
  })
})
