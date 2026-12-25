import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type GetCmsDocumentInput,
  getCmsDocumentStep,
} from "../get-cms-document"
import type { LayoutSectionConfig } from "../../../../lib/config/admin-shared/types/layout"
import type { Config } from "../../../../lib/config/types/config"
import type { DocumentRow } from "../../types/document"
import { DocumentStatus } from "../../../../lib/collection"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

type GraphInput = {
  entity: string
  fields: string[]
  filters: Record<string, unknown>
}

/**
 * Builds Query with its graph method.
 *
 * @param rows - The live rows the method returns.
 * @returns Query.
 */
const createQuery = (rows: Record<string, unknown>[] = []) => ({
  graph: jest.fn(
    async (_input: GraphInput, _options: Record<string, unknown>) => ({
      data: rows,
    })
  ),
})

/**
 * Runs the step.
 *
 * @param input - The collection and the document's id.
 * @param query - Query.
 * @param config - The CMS config, or the test config when left out.
 * @param logger - The logger.
 * @returns The step's output.
 */
const runStep = async (
  input: GetCmsDocumentInput,
  query = createQuery(),
  config?: Config,
  logger = { warn: jest.fn() }
): Promise<DocumentRow> => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(config ?? buildTestConfig()),
    [ContainerRegistrationKeys.QUERY]: query,
    [ContainerRegistrationKeys.LOGGER]: logger,
  }
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName in dependencies) {
        return dependencies[registrationName]
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = getCmsDocumentStep as unknown as (
    stepInput: GetCmsDocumentInput,
    context: { container: typeof container }
  ) => Promise<{ output: DocumentRow }>

  return (await invoke(input, { container })).output
}

describe("getCmsDocumentStep", () => {
  it("reads the document with its area rows and every configured block type", async () => {
    const query = createQuery([{ id: "tpost_1", mostra_areas: [] }])

    await runStep({ collection: "post", id: "tpost_1" }, query)

    expect(query.graph).toHaveBeenCalledWith(
      {
        entity: "test_post",
        fields: [
          "*",
          "tags.id",
          "mostra_areas.*",
          "mostra_areas.card_grids.*",
          "mostra_areas.image_texts.*",
          "mostra_areas.cards.*",
          "mostra_areas.heroes.*",
          "mostra_areas.texts.*",
          "mostra_areas.accordion_items.*",
        ],
        filters: { id: "tpost_1" },
      },
      {}
    )
  })

  it("returns the document's columns, its area rows without their blocks, and each area under its name", async () => {
    const area = {
      id: "tarea_1",
      mostra_name: "sections",
      mostra_parent_id: null,
      post_id: "tpost_1",
      card_grids: [
        {
          id: "tcgrid_1",
          title: "Chop",
          mostra_rank: 1,
          mostra_area_id: "tarea_1",
        },
      ],
      image_texts: [
        {
          id: "timgtx_1",
          body: "Hot",
          mostra_rank: 0,
          mostra_area_id: "tarea_1",
        },
      ],
    }
    const query = createQuery([
      {
        id: "tpost_1",
        mostra_status: DocumentStatus.DRAFT,
        updated_at: "2026-11-09T10:00:00.000Z",
        title: "Soup",
        mostra_areas: [area],
      },
    ])

    const document = await runStep({ collection: "post", id: "tpost_1" }, query)

    expect(document).toEqual({
      id: "tpost_1",
      mostra_status: DocumentStatus.DRAFT,
      updated_at: "2026-11-09T10:00:00.000Z",
      title: "Soup",
      mostra_areas: [
        { id: "tarea_1", mostra_name: "sections", mostra_parent_id: null },
      ],
      sections: [
        { ...area.image_texts[0], mostra_block_type: "image_text" },
        { ...area.card_grids[0], mostra_block_type: "card_grid", items: [] },
      ],
    })
  })

  it("puts a card grid's cards under it, and logs once the area rows no block it reads holds", async () => {
    const logger = { warn: jest.fn() }
    const query = createQuery([
      {
        id: "tpost_1",
        mostra_areas: [
          {
            id: "tarea_1",
            mostra_name: "sections",
            mostra_parent_id: null,
            card_grids: [
              { id: "tcgrid_1", mostra_rank: 0, mostra_area_id: "tarea_1" },
            ],
          },
          {
            id: "tarea_2",
            mostra_name: "items",
            mostra_parent_id: "tcgrid_1",
            cards: [
              { id: "tcard_1", mostra_rank: 0, mostra_area_id: "tarea_2" },
            ],
          },
          {
            id: "tarea_3",
            mostra_name: "items",
            mostra_parent_id: "tcgrid_gone",
          },
          {
            id: "tarea_4",
            mostra_name: "items",
            mostra_parent_id: "tcgrid_gone_too",
          },
        ],
      },
    ])

    const document = await runStep(
      { collection: "post", id: "tpost_1" },
      query,
      undefined,
      logger
    )

    expect((document.sections as Record<string, unknown>[])[0].items).toEqual([
      {
        id: "tcard_1",
        mostra_rank: 0,
        mostra_area_id: "tarea_2",
        mostra_block_type: "card",
      },
    ])
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("tarea_3, tarea_4")
    )
  })

  it("reads only the columns of a collection without areas", async () => {
    const config = buildTestConfig()
    delete config.collections[0].areas
    config.collections[0].admin.sections =
      config.collections[0].admin.sections.filter(
        ({ key }) => key !== "content"
      )
    const query = createQuery([{ id: "tpost_1" }])

    await runStep({ collection: "post", id: "tpost_1" }, query, config)

    expect(query.graph).toHaveBeenCalledWith(
      expect.objectContaining({ fields: ["*", "tags.id"] }),
      {}
    )
  })

  it("reads only the document's columns when the areas are left out", async () => {
    const query = createQuery([
      { id: "tpost_1", mostra_status: DocumentStatus.DRAFT },
    ])

    const document = await runStep(
      { collection: "post", id: "tpost_1", with_areas: false },
      query
    )

    expect(query.graph).toHaveBeenCalledWith(
      expect.objectContaining({ fields: ["*", "tags.id"] }),
      {}
    )
    expect(document).toEqual({
      id: "tpost_1",
      mostra_status: DocumentStatus.DRAFT,
    })
  })

  it("answers a manyToMany's ids under its key of ids, sorted", async () => {
    const query = createQuery([
      {
        id: "tpost_1",
        mostra_status: DocumentStatus.DRAFT,
        tags: [{ id: "tptag_2" }, { id: "tptag_1" }],
      },
    ])

    const document = await runStep(
      { collection: "post", id: "tpost_1", with_areas: false },
      query
    )

    expect(document).toEqual({
      id: "tpost_1",
      mostra_status: DocumentStatus.DRAFT,
      tag_ids: ["tptag_1", "tptag_2"],
    })
  })

  it("answers not found for an unknown or deleted document", async () => {
    await expect(
      runStep({ collection: "post", id: "tpost_gone" })
    ).rejects.toMatchObject({
      type: "not_found",
      message: 'Document "tpost_gone" was not found in collection "post"',
    })
  })

  it("reads by the slug field's column, in the status asked for", async () => {
    const query = createQuery([{ id: "tpost_1", slug: "soup" }])

    await runStep(
      {
        collection: "post",
        slug: "soup",
        status: DocumentStatus.PUBLISHED,
        with_areas: false,
      },
      query
    )

    expect(query.graph.mock.calls[0][0].filters).toEqual({
      slug: "soup",
      mostra_status: DocumentStatus.PUBLISHED,
    })
  })

  it("answers not found for an unknown slug, naming it", async () => {
    await expect(
      runStep({ collection: "post", slug: "gone" })
    ).rejects.toMatchObject({
      type: "not_found",
      message: 'Document with slug "gone" was not found in collection "post"',
    })
  })

  it("answers not found for a slug read of a collection without a slug field, reading nothing", async () => {
    const config = buildTestConfig()
    delete config.collections[0].fields?.slug
    const postSection = config.collections[0].admin
      .sections[0] as LayoutSectionConfig
    postSection.fields = postSection.fields.filter((item) => item !== "slug")
    const query = createQuery([{ id: "tpost_1" }])

    await expect(
      runStep({ collection: "post", slug: "soup" }, query, config)
    ).rejects.toMatchObject({
      type: "not_found",
      message: 'Collection "post" has no slug field',
    })
    expect(query.graph).not.toHaveBeenCalled()
  })

  it("reads through the cache with the collection's list tag when asked", async () => {
    const query = createQuery([{ id: "tpost_1" }])

    await runStep(
      { collection: "post", id: "tpost_1", with_areas: false, cache: true },
      query
    )

    expect(query.graph.mock.calls[0][1]).toEqual({
      cache: {
        enable: true,
        tags: ["TestPost:list:*"],
        computeAutomaticTags: true,
      },
    })
  })

  it("reads a cached document in the locale asked, with Medusa's translation list tag", async () => {
    const query = createQuery([{ id: "tpost_1" }])

    await runStep(
      {
        collection: "post",
        id: "tpost_1",
        with_areas: false,
        cache: true,
        locale: "de-de",
      },
      query
    )

    expect(query.graph.mock.calls[0][1]).toEqual({
      locale: "de-DE",
      cache: {
        enable: true,
        tags: ["TestPost:list:*", "Translation:list:*"],
        computeAutomaticTags: true,
      },
    })
  })

  it("passes no cache option by default", async () => {
    const query = createQuery([{ id: "tpost_1" }])

    await runStep(
      { collection: "post", id: "tpost_1", with_areas: false },
      query
    )

    expect(query.graph.mock.calls[0][1]).toEqual({})
  })

  it("reads only what the store's fields select, and warns of no area row a block type it skips holds", async () => {
    const logger = { warn: jest.fn() }
    const query = createQuery([
      {
        id: "tpost_1",
        title: "Soup",
        mostra_areas: [
          {
            id: "tarea_1",
            mostra_name: "sections",
            mostra_parent_id: null,
            card_grids: [],
          },
          {
            id: "tarea_2",
            mostra_name: "items",
            mostra_parent_id: "tcgrid_unread",
          },
        ],
      },
    ])

    await runStep(
      {
        collection: "post",
        id: "tpost_1",
        fields: ["title", "sections.card_grid.title"],
      },
      query,
      undefined,
      logger
    )

    expect(query.graph.mock.calls[0][0].fields.sort()).toEqual([
      "id",
      "mostra_areas.card_grids.id",
      "mostra_areas.card_grids.mostra_area_id",
      "mostra_areas.card_grids.mostra_rank",
      "mostra_areas.card_grids.title",
      "mostra_areas.id",
      "mostra_areas.mostra_name",
      "mostra_areas.mostra_parent_id",
      "title",
    ])
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it("asks for published related documents only when the fields go through a relation", async () => {
    const throughRelation = createQuery([{ id: "tpost_1" }])
    const idsOnly = createQuery([{ id: "tpost_1" }])

    await runStep(
      {
        collection: "post",
        id: "tpost_1",
        fields: ["title", "related_post.title"],
      },
      throughRelation
    )
    await runStep(
      { collection: "post", id: "tpost_1", fields: ["title", "tag_ids"] },
      idsOnly
    )

    expect(throughRelation.graph.mock.calls[0][0]).toMatchObject({
      context: {
        mostra: {
          populateWhere: {
            related_post: { mostra_status: DocumentStatus.PUBLISHED },
          },
        },
      },
    })
    expect(idsOnly.graph.mock.calls[0][0]).not.toHaveProperty("context")
  })

  it("answers not found for an unknown collection", async () => {
    await expect(
      runStep({ collection: "unknown", id: "tpost_1" })
    ).rejects.toMatchObject({ type: "not_found" })
  })
})
