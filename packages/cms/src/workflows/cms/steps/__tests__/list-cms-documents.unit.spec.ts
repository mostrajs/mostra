import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type ListCmsDocumentsInput,
  type ListCmsDocumentsOutput,
  listCmsDocumentsStep,
} from "../list-cms-documents"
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
  pagination: { skip: number; take: number; order: Record<string, string> }
}

/**
 * Builds a document as Query returns it.
 *
 * @param overrides - Columns to set on the document.
 * @returns The document.
 */
const buildDocument = (overrides: Partial<DocumentRow> = {}): DocumentRow => ({
  id: "tpost_1",
  mostra_status: DocumentStatus.DRAFT,
  updated_at: "2026-11-09T10:00:00.000Z",
  title: "Soup",
  ...overrides,
})

/**
 * Builds Query with its graph method.
 *
 * @param documents - The page the method returns.
 * @param count - The total count its metadata reports.
 * @returns Query.
 */
const createQuery = (
  documents: DocumentRow[] = [buildDocument()],
  count = documents.length
) => ({
  graph: jest.fn(
    async (_input: GraphInput, _options: Record<string, unknown>) => ({
      data: documents,
      metadata: { count, skip: 0, take: documents.length },
    })
  ),
})

/**
 * Runs the step with a container holding the CMS module and Query.
 *
 * @param input - The step's input, over the post collection unless it says otherwise.
 * @param query - Query.
 * @returns The step's output.
 */
const runStep = async (
  input: Partial<ListCmsDocumentsInput>,
  query = createQuery()
): Promise<ListCmsDocumentsOutput> => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(buildTestConfig()),
    [ContainerRegistrationKeys.QUERY]: query,
  }
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName in dependencies) {
        return dependencies[registrationName]
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = listCmsDocumentsStep as unknown as (
    stepInput: ListCmsDocumentsInput,
    context: { container: typeof container }
  ) => Promise<{ output: ListCmsDocumentsOutput }>

  const response = await invoke(
    { collection: "post", limit: 20, offset: 0, ...input },
    { container }
  )

  return response.output
}

describe("listCmsDocumentsStep", () => {
  it("returns the page of documents with the total count", async () => {
    const documents = [buildDocument(), buildDocument({ id: "tpost_2" })]

    const result = await runStep({}, createQuery(documents, 7))

    expect(result).toEqual({ documents, count: 7 })
  })

  it("reads the model's columns with no filter, the newest edits first, by default", async () => {
    const query = createQuery()

    await runStep({}, query)

    expect(query.graph).toHaveBeenCalledWith(
      {
        entity: "test_post",
        fields: ["*"],
        filters: {},
        pagination: { skip: 0, take: 20, order: { updated_at: "DESC" } },
      },
      {}
    )
  })

  it("passes the store's filters, status keeping its own value", async () => {
    const query = createQuery()

    await runStep(
      {
        filters: { featured: true, mostra_status: DocumentStatus.DRAFT },
        status: DocumentStatus.PUBLISHED,
      },
      query
    )

    expect(query.graph.mock.calls[0][0].filters).toEqual({
      featured: true,
      mostra_status: DocumentStatus.PUBLISHED,
    })
  })

  it("turns each value of a filterable field into its field's operator", async () => {
    const query = createQuery()

    await runStep(
      {
        filters: {
          status: "reviewed",
          related_post_id: ["tpost_1", "tpost_2"],
          keywords: ["quick", "cheap"],
          tag_ids: "tptag_1",
        },
      },
      query
    )

    expect(query.graph.mock.calls[0][0].filters).toEqual({
      status: { $in: ["reviewed"] },
      related_post_id: { $in: ["tpost_1", "tpost_2"] },
      keywords: { $overlap: ["quick", "cheap"] },
      tags: { id: { $in: ["tptag_1"] } },
    })
  })

  it("turns a relation's object into its target's filters, its documents published and not deleted", async () => {
    const query = createQuery()

    await runStep(
      {
        filters: {
          $or: [
            {
              related_post: {
                featured: true,
                mostra_status: DocumentStatus.DRAFT,
              },
            },
            { tags: { id: { $exists: true } } },
          ],
        },
      },
      query
    )

    expect(query.graph.mock.calls[0][0].filters).toEqual({
      $or: [
        {
          related_post: {
            featured: true,
            mostra_status: DocumentStatus.PUBLISHED,
            deleted_at: null,
          },
        },
        {
          tags: {
            id: { $exists: true },
            mostra_status: DocumentStatus.PUBLISHED,
            deleted_at: null,
          },
        },
      ],
    })
  })

  it("passes q and status as filters", async () => {
    const query = createQuery()

    await runStep({ q: "soup", status: DocumentStatus.PUBLISHED }, query)

    expect(query.graph.mock.calls[0][0].filters).toEqual({
      q: "soup",
      mostra_status: DocumentStatus.PUBLISHED,
    })
  })

  it("turns limit and offset into take and skip", async () => {
    const query = createQuery()

    await runStep({ limit: 5, offset: 10 }, query)

    expect(query.graph.mock.calls[0][0].pagination).toMatchObject({
      skip: 10,
      take: 5,
    })
  })

  it.each([
    ["title", { title: "ASC" }],
    ["-title", { title: "DESC" }],
    ["mostra_status", { mostra_status: "ASC" }],
  ])("orders by %s", async (order, expected) => {
    const query = createQuery()

    await runStep({ order }, query)

    expect(query.graph.mock.calls[0][0].pagination.order).toEqual(expected)
  })

  it.each(["extra", "keywords", "nope", "body"])(
    "refuses to order by %s, which is not a scalar column or holds rich text",
    async (order) => {
      const query = createQuery()

      await expect(runStep({ order }, query)).rejects.toMatchObject({
        type: "invalid_data",
      })
      expect(query.graph).not.toHaveBeenCalled()
    }
  )

  it("reads through the cache with the collection's list tag when asked", async () => {
    const query = createQuery()

    await runStep({ cache: true }, query)

    expect(query.graph.mock.calls[0][1]).toEqual({
      cache: {
        enable: true,
        tags: ["TestPost:list:*"],
        computeAutomaticTags: true,
      },
    })
  })

  it("reads a cached page in the locale asked, with Medusa's translation list tag", async () => {
    const query = createQuery()

    await runStep({ cache: true, locale: "de-de" }, query)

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
    const query = createQuery()

    await runStep({}, query)

    expect(query.graph.mock.calls[0][1]).toEqual({})
  })

  it("reads only what the store's fields select, and builds the areas they name", async () => {
    const query = createQuery([
      buildDocument({
        mostra_areas: [
          {
            id: "tarea_1",
            mostra_name: "sections",
            mostra_parent_id: null,
            card_grids: [
              {
                id: "tcgrid_1",
                mostra_rank: 0,
                mostra_area_id: "tarea_1",
                title: "Cut",
              },
            ],
          },
        ],
      }),
    ])

    const result = await runStep(
      { fields: ["title", "sections.card_grid.title"] },
      query
    )

    expect(query.graph.mock.calls[0][0].fields).toEqual(
      expect.arrayContaining(["title", "mostra_areas.card_grids.title"])
    )
    expect(result.documents[0].sections).toEqual([
      expect.objectContaining({
        id: "tcgrid_1",
        mostra_block_type: "card_grid",
      }),
    ])
  })

  it("asks for published related documents only when the fields go through a relation", async () => {
    const throughRelation = createQuery()
    const idsOnly = createQuery()

    await runStep({ fields: ["title", "tags.name"] }, throughRelation)
    await runStep({ fields: ["title", "tag_ids"] }, idsOnly)

    expect(throughRelation.graph.mock.calls[0][0]).toMatchObject({
      context: {
        mostra: {
          populateWhere: { tags: { mostra_status: DocumentStatus.PUBLISHED } },
        },
      },
    })
    expect(idsOnly.graph.mock.calls[0][0]).not.toHaveProperty("context")
  })

  it("keeps the rows of a relation the fields name, beside its key of ids", async () => {
    const tags = [
      { id: "tptag_2", name: "Stew" },
      { id: "tptag_1", name: "Soup" },
    ]

    const result = await runStep(
      { fields: ["tag_ids", "tags.name"] },
      createQuery([buildDocument({ tags })])
    )

    expect(result.documents[0]).toMatchObject({
      tag_ids: ["tptag_1", "tptag_2"],
      tags,
    })
  })

  it("refuses a page of more than 50 that reads areas, reading nothing", async () => {
    const query = createQuery()

    await expect(
      runStep({ fields: ["sections.*"], limit: 51 }, query)
    ).rejects.toMatchObject({ type: "invalid_data" })
    expect(query.graph).not.toHaveBeenCalled()
  })

  it("refuses an unknown collection", async () => {
    await expect(runStep({ collection: "nope" })).rejects.toMatchObject({
      type: "not_found",
    })
  })
})
