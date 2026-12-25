import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildDocumentAreas } from "../../areas/build-document-areas"
import { prepareDocumentWrite } from "../prepare-document-write"
import type {
  DocumentSubmission,
  SubmittedBlock,
} from "../../admin-shared/types/document-write"
import type { LayoutSectionConfig } from "../../../config/admin-shared/types/layout"
import type { Registry } from "../../../registry/types/registry"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

const registry = prepareRegistry(buildTestConfig())

/**
 * Builds a rich text document of one paragraph, as an image with text's body holds it.
 *
 * @param text - The paragraph's text.
 * @returns The document.
 */
const buildRichText = (text: string) => ({
  root: {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", text }] }],
  },
})

const HOT = buildRichText("Hot")
const HOT_JSON = JSON.stringify(HOT)
const WARM = buildRichText("Warm")
const WARM_JSON = JSON.stringify(WARM)

/**
 * Builds a registry whose posts also have an `aside` area of images with text.
 *
 * @returns The registry.
 */
const buildRegistryWithAside = (): Registry => {
  const config = buildTestConfig()
  config.collections[0].areas!.aside = {
    label: "Aside",
    blocks: ["image_text"],
  }
  ;(
    config.collections[0].admin.sections.find(
      ({ key }) => key === "content"
    ) as LayoutSectionConfig
  ).areas!.push("aside")

  return prepareRegistry(config)
}

/**
 * Builds a registry whose `sections` area allows card grids only, so its images with text are stale.
 *
 * @returns The registry.
 */
const buildRegistryWithoutImageTexts = (): Registry => {
  const config = buildTestConfig()
  config.collections[0].areas!.sections.blocks = ["card_grid"]

  return prepareRegistry(config)
}

/**
 * Builds the stored post `tpost_1` as `get-cms-document` returns it.
 *
 * @param areaRows - The area rows, with their block rows under their relations.
 * @param fromRegistry - The registry the read resolves areas with.
 * @returns The post, with its area rows under `mostra_areas` and its areas under their names.
 */
const buildStored = (
  areaRows: Record<string, unknown>[] = [
    {
      id: "tarea_1",
      mostra_name: "sections",
      mostra_parent_id: null,
      post_id: "tpost_1",
      card_grids: [
        {
          id: "tcgrid_1",
          title: "Chop",
          mostra_rank: 0,
          mostra_area_id: "tarea_1",
        },
        {
          id: "tcgrid_2",
          title: "Cook",
          mostra_rank: 2,
          mostra_area_id: "tarea_1",
        },
      ],
      image_texts: [
        {
          id: "timgtx_1",
          body: HOT_JSON,
          mostra_rank: 1,
          mostra_area_id: "tarea_1",
        },
      ],
    },
  ],
  fromRegistry: Registry = registry
): Record<string, unknown> => {
  const document = { id: "tpost_1", title: "Soup", mostra_areas: areaRows }

  return {
    ...document,
    ...buildDocumentAreas(
      fromRegistry,
      fromRegistry.collections.post,
      document
    ),
  }
}

/**
 * Builds an edit of `tpost_1` by `user_2`.
 *
 * @param areas - The areas the body holds.
 * @returns The submission.
 */
const buildEdit = (
  areas?: Record<string, SubmittedBlock[]>
): DocumentSubmission => ({
  ownValues: { title: "Broth" },
  mostra_updated_by: "user_2",
  areas,
})

/**
 * Prepares the write of a save of `tpost_1`.
 *
 * @param stored - The stored post, or nothing for a new one.
 * @param submitted - What the save submits.
 * @param fromRegistry - The registry of the save.
 * @returns The write.
 */
const prepareSave = (
  stored: Record<string, unknown> | undefined,
  submitted: DocumentSubmission,
  fromRegistry: Registry = registry
) =>
  prepareDocumentWrite(
    fromRegistry,
    fromRegistry.collections.post,
    "tpost_1",
    stored,
    submitted
  )

describe("prepareDocumentWrite", () => {
  it("creates a new document's row with its values and authorship", () => {
    const write = prepareSave(undefined, {
      ownValues: { title: "Soup" },
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
    })

    expect(write).toEqual({
      create: [
        {
          serviceKey: "TestPost",
          rows: [
            {
              id: "tpost_1",
              title: "Soup",
              mostra_created_by: "user_1",
              mostra_updated_by: "user_1",
            },
          ],
        },
      ],
      update: [],
      delete: [],
    })
  })

  it("writes a manyToMany's ids under its relation, which the generated method takes", () => {
    const write = prepareSave(undefined, {
      ownValues: { title: "Soup", tag_ids: ["tptag_1", "tptag_2"] },
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
    })

    expect(write.create[0].rows[0]).toEqual({
      id: "tpost_1",
      title: "Soup",
      tags: ["tptag_1", "tptag_2"],
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
    })
  })

  it("updates an edited document's values and editor, and leaves an absent area as stored", () => {
    const write = prepareSave(buildStored(), buildEdit())

    expect(write).toEqual({
      create: [],
      update: [
        {
          serviceKey: "TestPost",
          rows: [
            { id: "tpost_1", title: "Broth", mostra_updated_by: "user_2" },
          ],
        },
      ],
      delete: [],
    })
  })

  it("reorders blocks by giving the same ids new ranks, creating and deleting nothing", () => {
    const write = prepareSave(
      buildStored(),
      buildEdit({
        sections: [
          { id: "tcgrid_2", mostra_block_type: "card_grid", title: "Cook" },
          { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
        ],
      })
    )

    expect(write.create).toEqual([])
    expect(write.delete).toEqual([])
    expect(write.update).toEqual([
      {
        serviceKey: "TestPost",
        rows: [{ id: "tpost_1", title: "Broth", mostra_updated_by: "user_2" }],
      },
      {
        serviceKey: "TestCardGrid",
        rows: [
          {
            id: "tcgrid_2",
            title: "Cook",
            mostra_rank: 0,
            mostra_area_id: "tarea_1",
          },
          {
            id: "tcgrid_1",
            title: "Chop",
            mostra_rank: 2,
            mostra_area_id: "tarea_1",
          },
        ],
      },
      {
        serviceKey: "TestImageText",
        rows: [
          {
            id: "timgtx_1",
            body: HOT_JSON,
            mostra_rank: 1,
            mostra_area_id: "tarea_1",
          },
        ],
      },
    ])
  })

  it("deletes a block whose type changed and creates one of the new type", () => {
    const write = prepareSave(
      buildStored(),
      buildEdit({
        sections: [
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
          { id: "timgtx_1", mostra_block_type: "card_grid", title: "Rest" },
          { id: "tcgrid_2", mostra_block_type: "card_grid", title: "Cook" },
        ],
      })
    )

    expect(write.create).toEqual([
      {
        serviceKey: "TestCardGrid",
        rows: [
          {
            id: expect.stringMatching(/^tcgrid_/),
            title: "Rest",
            mostra_rank: 1,
            mostra_area_id: "tarea_1",
          },
        ],
      },
    ])
    expect(write.delete).toEqual([
      { serviceKey: "TestImageText", ids: ["timgtx_1"] },
    ])
  })

  it("moves a block to another area of the document by updating its area", () => {
    const withAside = buildRegistryWithAside()
    const stored = buildStored(
      [
        {
          id: "tarea_1",
          mostra_name: "sections",
          mostra_parent_id: null,
          post_id: "tpost_1",
          image_texts: [
            {
              id: "timgtx_1",
              body: HOT_JSON,
              mostra_rank: 0,
              mostra_area_id: "tarea_1",
            },
          ],
        },
        {
          id: "tarea_2",
          mostra_name: "aside",
          mostra_parent_id: null,
          post_id: "tpost_1",
        },
      ],
      withAside
    )

    const write = prepareSave(
      stored,
      buildEdit({
        sections: [],
        aside: [{ id: "timgtx_1", mostra_block_type: "image_text", body: HOT }],
      }),
      withAside
    )

    expect(write.create).toEqual([])
    expect(write.delete).toEqual([])
    expect(write.update[1]).toEqual({
      serviceKey: "TestImageText",
      rows: [
        {
          id: "timgtx_1",
          body: HOT_JSON,
          mostra_rank: 0,
          mostra_area_id: "tarea_2",
        },
      ],
    })
  })

  it("creates a block whose id is not stored, with a new id", () => {
    const write = prepareSave(
      buildStored(),
      buildEdit({
        sections: [
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
          { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
          { id: "tcgrid_2", mostra_block_type: "card_grid", title: "Cook" },
          { id: "tcgrid_9", mostra_block_type: "card_grid", title: "Serve" },
        ],
      })
    )

    expect(write.create).toEqual([
      {
        serviceKey: "TestCardGrid",
        rows: [
          {
            id: expect.stringMatching(/^tcgrid_/),
            title: "Serve",
            mostra_rank: 3,
            mostra_area_id: "tarea_1",
          },
        ],
      },
    ])
    expect(write.create[0].rows[0].id).not.toBe("tcgrid_9")
    expect(write.delete).toEqual([])
  })

  it("deletes a stored block the area no longer carries", () => {
    const write = prepareSave(
      buildStored(),
      buildEdit({
        sections: [
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
          { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
        ],
      })
    )

    expect(write.create).toEqual([])
    expect(write.delete).toEqual([
      { serviceKey: "TestCardGrid", ids: ["tcgrid_2"] },
    ])
  })

  it("deletes every block of an area sent empty", () => {
    const write = prepareSave(buildStored(), buildEdit({ sections: [] }))

    expect(write.delete).toEqual([
      { serviceKey: "TestCardGrid", ids: ["tcgrid_1", "tcgrid_2"] },
      { serviceKey: "TestImageText", ids: ["timgtx_1"] },
    ])
  })

  it("keeps a stale block sent as its id and type, updating its rank only", () => {
    const withoutImageTexts = buildRegistryWithoutImageTexts()

    const write = prepareSave(
      buildStored(undefined, withoutImageTexts),
      buildEdit({
        sections: [
          { id: "timgtx_1", mostra_block_type: "image_text" },
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
          { id: "tcgrid_2", mostra_block_type: "card_grid", title: "Cook" },
        ],
      }),
      withoutImageTexts
    )

    expect(write.delete).toEqual([])
    expect(write.update).toContainEqual({
      serviceKey: "TestImageText",
      rows: [{ id: "timgtx_1", mostra_rank: 0 }],
    })
  })

  it("creates a new document with blocks, parents first", () => {
    const write = prepareSave(undefined, {
      ownValues: { title: "Soup" },
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
      areas: {
        sections: [
          { mostra_block_type: "card_grid", title: "Chop" },
          { mostra_block_type: "image_text", body: HOT },
        ],
      },
    })
    const areaId = write.create[1].rows[0].id

    expect(write.create.map(({ serviceKey }) => serviceKey)).toEqual([
      "TestPost",
      "TestArea",
      "TestCardGrid",
      "TestImageText",
    ])
    expect(write.create[1].rows).toEqual([
      {
        id: expect.stringMatching(/^tarea_/),
        mostra_name: "sections",
        mostra_parent_id: null,
        post_id: "tpost_1",
      },
    ])
    expect(write.create[2].rows).toEqual([
      {
        id: expect.stringMatching(/^tcgrid_/),
        title: "Chop",
        mostra_rank: 0,
        mostra_area_id: areaId,
      },
    ])
    expect(write.create[3].rows).toEqual([
      {
        id: expect.stringMatching(/^timgtx_/),
        body: HOT_JSON,
        mostra_rank: 1,
        mostra_area_id: areaId,
      },
    ])
    expect(write.update).toEqual([])
    expect(write.delete).toEqual([])
  })

  it("creates the row of an area that has none yet, before its blocks", () => {
    const withAside = buildRegistryWithAside()

    const write = prepareSave(
      buildStored(undefined, withAside),
      buildEdit({
        sections: [
          { mostra_block_type: "card_grid", title: "Plate" },
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
          { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
          { id: "tcgrid_2", mostra_block_type: "card_grid", title: "Cook" },
        ],
        aside: [{ mostra_block_type: "image_text", body: WARM }],
      }),
      withAside
    )

    expect(write.create.map(({ serviceKey }) => serviceKey)).toEqual([
      "TestArea",
      "TestCardGrid",
      "TestImageText",
    ])
    expect(write.create[0].rows).toEqual([
      {
        id: expect.stringMatching(/^tarea_/),
        mostra_name: "aside",
        mostra_parent_id: null,
        post_id: "tpost_1",
      },
    ])
    expect(write.create[2].rows[0]).toMatchObject({
      body: WARM_JSON,
      mostra_rank: 0,
      mostra_area_id: write.create[0].rows[0].id,
    })
  })
})

/**
 * Builds the stored post `tpost_1` with one card grid `tcgrid_1` in `sections`, holding in its `items` a card
 * `tcard_1` and a card grid `tcgrid_2`, which holds a card `tcard_2` in its own `items`.
 *
 * @returns The post as `get-cms-document` returns it.
 */
const buildNestedStored = (): Record<string, unknown> =>
  buildStored([
    {
      id: "tarea_1",
      mostra_name: "sections",
      mostra_parent_id: null,
      post_id: "tpost_1",
      card_grids: [
        {
          id: "tcgrid_1",
          title: "Chop",
          mostra_rank: 0,
          mostra_area_id: "tarea_1",
        },
      ],
    },
    {
      id: "tarea_2",
      mostra_name: "items",
      mostra_parent_id: "tcgrid_1",
      post_id: "tpost_1",
      cards: [
        {
          id: "tcard_1",
          title: "Sharp",
          mostra_rank: 0,
          mostra_area_id: "tarea_2",
        },
      ],
      card_grids: [
        {
          id: "tcgrid_2",
          title: "Halve",
          mostra_rank: 1,
          mostra_area_id: "tarea_2",
        },
      ],
    },
    {
      id: "tarea_3",
      mostra_name: "items",
      mostra_parent_id: "tcgrid_2",
      post_id: "tpost_1",
      cards: [
        {
          id: "tcard_2",
          title: "Slow",
          mostra_rank: 0,
          mostra_area_id: "tarea_3",
        },
      ],
    },
  ])

/**
 * Lists the rows one kind of call writes to a model.
 *
 * @param calls - The calls of one kind.
 * @param serviceKey - The model's service serviceKey.
 * @returns The rows, or none.
 */
const listRows = (
  calls: { serviceKey: string; rows: Record<string, unknown>[] }[],
  serviceKey: string
) => calls.find((call) => call.serviceKey === serviceKey)?.rows ?? []

/**
 * Lists the ids the write soft-deletes of a model.
 *
 * @param write - The write.
 * @param serviceKey - The model's service serviceKey.
 * @returns The ids, or none.
 */
const listDeletedIds = (
  write: ReturnType<typeof prepareSave>,
  serviceKey: string
) => write.delete.find((call) => call.serviceKey === serviceKey)?.ids ?? []

describe("prepareDocumentWrite, on areas", () => {
  it("creates a new card grid's items: the card grid's id first, its area's row under it, area rows before blocks", () => {
    const write = prepareSave(undefined, {
      ownValues: { title: "Soup" },
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
      areas: {
        sections: [
          {
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [{ mostra_block_type: "card", title: "Sharp" }],
          },
        ],
      },
    })
    const [cardGrid] = listRows(write.create, "TestCardGrid")
    const [card] = listRows(write.create, "TestCard")
    const areaRows = listRows(write.create, "TestArea")

    expect(cardGrid).not.toHaveProperty("items")
    expect(areaRows).toEqual([
      expect.objectContaining({
        mostra_name: "sections",
        mostra_parent_id: null,
      }),
      {
        id: expect.stringMatching(/^tarea_/),
        mostra_name: "items",
        mostra_parent_id: cardGrid.id,
        post_id: "tpost_1",
      },
    ])
    expect(card).toEqual({
      id: expect.stringMatching(/^tcard_/),
      title: "Sharp",
      mostra_rank: 0,
      mostra_area_id: areaRows[1].id,
    })
    expect(write.create.map(({ serviceKey }) => serviceKey)).toEqual([
      "TestPost",
      "TestArea",
      "TestCardGrid",
      "TestCard",
    ])
  })

  it("updates stored cards in place, two levels down, and writes no area row again", () => {
    const write = prepareSave(
      buildNestedStored(),
      buildEdit({
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [
              {
                id: "tcgrid_2",
                mostra_block_type: "card_grid",
                title: "Halve",
                items: [
                  { id: "tcard_2", mostra_block_type: "card", title: "Slower" },
                ],
              },
              { id: "tcard_1", mostra_block_type: "card", title: "Sharp" },
            ],
          },
        ],
      })
    )

    expect(listRows(write.create, "TestArea")).toEqual([])
    expect(listRows(write.update, "TestCard")).toEqual([
      {
        id: "tcard_2",
        title: "Slower",
        mostra_rank: 0,
        mostra_area_id: "tarea_3",
      },
      {
        id: "tcard_1",
        title: "Sharp",
        mostra_rank: 1,
        mostra_area_id: "tarea_2",
      },
    ])
    expect(write.delete).toEqual([])
  })

  it("moves a card from the inner card grid's items to the outer card grid's, deleting nothing", () => {
    const write = prepareSave(
      buildNestedStored(),
      buildEdit({
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [
              { id: "tcard_1", mostra_block_type: "card", title: "Sharp" },
              { id: "tcard_2", mostra_block_type: "card", title: "Slow" },
              {
                id: "tcgrid_2",
                mostra_block_type: "card_grid",
                title: "Halve",
                items: [],
              },
            ],
          },
        ],
      })
    )

    expect(listRows(write.update, "TestCard")).toEqual([
      {
        id: "tcard_1",
        title: "Sharp",
        mostra_rank: 0,
        mostra_area_id: "tarea_2",
      },
      {
        id: "tcard_2",
        title: "Slow",
        mostra_rank: 1,
        mostra_area_id: "tarea_2",
      },
    ])
    expect(write.delete).toEqual([])
  })

  it("keeps two card grids' areas of one name apart", () => {
    const write = prepareSave(
      buildNestedStored(),
      buildEdit({
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [
              {
                id: "tcgrid_2",
                mostra_block_type: "card_grid",
                title: "Halve",
              },
            ],
          },
          {
            mostra_block_type: "card_grid",
            title: "Serve",
            items: [{ mostra_block_type: "card", title: "Warm plates" }],
          },
        ],
      })
    )
    const newCardGrid = listRows(write.create, "TestCardGrid")[0]

    expect(listRows(write.create, "TestArea")).toEqual([
      expect.objectContaining({
        mostra_name: "items",
        mostra_parent_id: newCardGrid.id,
      }),
    ])
    // tcgrid_2 kept its items, whose serviceKey the body left out.
    expect(listDeletedIds(write, "TestCard")).toEqual(["tcard_1"])
    expect(listDeletedIds(write, "TestArea")).toEqual([])
  })

  it("removes a card grid with everything its items hold, at two levels, area rows last", () => {
    const write = prepareSave(buildNestedStored(), buildEdit({ sections: [] }))

    expect(write.delete).toEqual([
      { serviceKey: "TestCardGrid", ids: ["tcgrid_1", "tcgrid_2"] },
      { serviceKey: "TestCard", ids: ["tcard_1", "tcard_2"] },
      { serviceKey: "TestArea", ids: ["tarea_2", "tarea_3"] },
    ])
  })

  it("spares a card the body moved out of a removed card grid", () => {
    const write = prepareSave(
      buildNestedStored(),
      buildEdit({
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [
              { id: "tcard_1", mostra_block_type: "card", title: "Sharp" },
              { id: "tcard_2", mostra_block_type: "card", title: "Slow" },
            ],
          },
        ],
      })
    )

    expect(listRows(write.update, "TestCard")).toEqual([
      {
        id: "tcard_1",
        title: "Sharp",
        mostra_rank: 0,
        mostra_area_id: "tarea_2",
      },
      {
        id: "tcard_2",
        title: "Slow",
        mostra_rank: 1,
        mostra_area_id: "tarea_2",
      },
    ])
    expect(write.delete).toEqual([
      { serviceKey: "TestCardGrid", ids: ["tcgrid_2"] },
      { serviceKey: "TestArea", ids: ["tarea_3"] },
    ])
  })

  it("deletes the tree of a card grid whose type changed in place", () => {
    const write = prepareSave(
      buildNestedStored(),
      buildEdit({
        sections: [
          { id: "tcgrid_1", mostra_block_type: "image_text", body: HOT },
        ],
      })
    )

    expect(listRows(write.create, "TestImageText")).toHaveLength(1)
    expect(listDeletedIds(write, "TestCardGrid")).toEqual([
      "tcgrid_1",
      "tcgrid_2",
    ])
    expect(listDeletedIds(write, "TestArea")).toEqual(["tarea_2", "tarea_3"])
  })

  it("keeps a stale card grid's items as stored", () => {
    const config = buildTestConfig()
    config.blocks![0].areas!.items.blocks = ["card"]
    const narrowed = prepareRegistry(config)

    const write = prepareSave(
      buildStored(
        [
          {
            id: "tarea_1",
            mostra_name: "sections",
            mostra_parent_id: null,
            post_id: "tpost_1",
            card_grids: [
              { id: "tcgrid_1", mostra_rank: 0, mostra_area_id: "tarea_1" },
            ],
          },
          {
            id: "tarea_2",
            mostra_name: "items",
            mostra_parent_id: "tcgrid_1",
            post_id: "tpost_1",
            card_grids: [
              { id: "tcgrid_2", mostra_rank: 0, mostra_area_id: "tarea_2" },
            ],
          },
          {
            id: "tarea_3",
            mostra_name: "items",
            mostra_parent_id: "tcgrid_2",
            post_id: "tpost_1",
            cards: [
              { id: "tcard_1", mostra_rank: 0, mostra_area_id: "tarea_3" },
            ],
          },
        ],
        narrowed
      ),
      buildEdit({
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            items: [{ id: "tcgrid_2", mostra_block_type: "card_grid" }],
          },
        ],
      }),
      narrowed
    )

    expect(listRows(write.update, "TestCardGrid")).toEqual([
      { id: "tcgrid_1", mostra_rank: 0, mostra_area_id: "tarea_1" },
      { id: "tcgrid_2", mostra_rank: 0 },
    ])
    expect(write.delete).toEqual([])
  })
})

describe("prepareDocumentWrite, on rich text", () => {
  const document = {
    root: {
      type: "root",
      children: [
        { type: "paragraph", children: [{ type: "text", text: "Hot" }] },
      ],
    },
  }
  const empty = {
    root: { type: "root", children: [{ type: "paragraph", children: [] }] },
  }

  /**
   * Builds a registry whose post's cover and image with text's body are `richtext` fields.
   *
   * @returns The registry.
   */
  const buildRichTextRegistry = (): Registry => {
    const config = buildTestConfig()
    config.collections[0].fields!.cover = {
      type: FieldType.RICHTEXT,
      label: "Body",
    }
    config.blocks!.find(({ slug }) => slug === "image_text")!.fields!.body = {
      type: FieldType.RICHTEXT,
      label: "Body",
    }

    return prepareRegistry(config)
  }

  it("writes a document's rich text as its JSON, and an empty one as null", () => {
    const richTextRegistry = buildRichTextRegistry()

    expect(
      prepareSave(
        undefined,
        { ownValues: { title: "Soup", cover: document } },
        richTextRegistry
      ).create[0].rows[0]
    ).toEqual({ id: "tpost_1", title: "Soup", cover: JSON.stringify(document) })
    expect(
      prepareSave(
        buildStored(),
        { ownValues: { cover: empty } },
        richTextRegistry
      ).update[0].rows[0]
    ).toEqual({ id: "tpost_1", cover: null })
  })

  it("writes a block's rich text as its JSON, in a card grid's items too", () => {
    const write = prepareSave(
      undefined,
      {
        ownValues: { title: "Soup" },
        areas: {
          sections: [
            { mostra_block_type: "image_text", body: document },
            {
              mostra_block_type: "card_grid",
              title: "Chop",
              items: [{ mostra_block_type: "card_grid", title: "Halve" }],
            },
          ],
        },
      },
      buildRichTextRegistry()
    )
    const imageTexts = write.create.find(
      ({ serviceKey }) => serviceKey === "TestImageText"
    )

    expect(imageTexts?.rows[0]).toMatchObject({
      body: JSON.stringify(document),
    })
  })

  it("leaves a value of another field as it is", () => {
    expect(
      prepareSave(buildStored(), { ownValues: { notes: '{"root":1}' } })
        .update[0].rows[0]
    ).toEqual({ id: "tpost_1", notes: '{"root":1}' })
  })
})
