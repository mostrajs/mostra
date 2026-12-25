import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type ListCmsReferencesInput,
  listCmsReferencesStep,
} from "../list-cms-references"
import type { DocumentReference } from "../../types/document-reference"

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
 * Builds Query with its graph method, answering the live rows of each entity.
 *
 * @param rows - Per entity, the ids of the rows it holds.
 * @returns Query.
 */
const createQuery = (rows: Record<string, string[]> = {}) => ({
  graph: jest.fn(async ({ entity }: GraphInput) => ({
    data: (rows[entity] ?? []).map((id) => ({ id })),
  })),
})

/**
 * Runs the step.
 *
 * @param input - The collection and the document's id.
 * @param query - Query.
 * @returns The step's output.
 */
const runStep = async (
  input: ListCmsReferencesInput,
  query = createQuery()
): Promise<DocumentReference[]> => {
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
  const invoke = listCmsReferencesStep as unknown as (
    stepInput: ListCmsReferencesInput,
    context: { container: typeof container }
  ) => Promise<{ output: DocumentReference[] }>

  return (await invoke(input, { container })).output
}

describe("listCmsReferencesStep", () => {
  it("reads every relationship pointing at the collection, by its key", async () => {
    const query = createQuery({
      test_site_settings: ["tsset_1"],
      test_post: ["tpost_2"],
    })

    const references = await runStep(
      { collection: "post", id: "tpost_1" },
      query
    )

    expect(references).toEqual(
      expect.arrayContaining([
        {
          collection: "site_settings",
          field: "featured_post_id",
          id: "tsset_1",
        },
        { collection: "post", field: "related_post_id", id: "tpost_2" },
      ])
    )
    expect(references).toHaveLength(2)
    expect(query.graph).toHaveBeenCalledWith({
      entity: "test_site_settings",
      fields: ["id"],
      filters: { featured_post_id: "tpost_1" },
    })
    expect(query.graph).toHaveBeenCalledWith({
      entity: "test_post",
      fields: ["id"],
      filters: { related_post_id: "tpost_1" },
    })
  })

  it("leaves a document pointing at itself out of its own references", async () => {
    await expect(
      runStep(
        { collection: "post", id: "tpost_1" },
        createQuery({ test_post: ["tpost_1"] })
      )
    ).resolves.toEqual([])
  })

  it("answers no reference when nothing points at the document", async () => {
    await expect(
      runStep({ collection: "post", id: "tpost_1" })
    ).resolves.toEqual([])
  })

  it("reads the rows that hold a document through a manyToMany's pivot", async () => {
    const query = createQuery({ test_post: ["tpost_1"] })

    await expect(
      runStep({ collection: "post_tag", id: "tptag_1" }, query)
    ).resolves.toEqual([
      { collection: "post", field: "tag_ids", id: "tpost_1" },
    ])
    expect(query.graph).toHaveBeenCalledWith({
      entity: "test_post",
      fields: ["id"],
      filters: { tags: { id: "tptag_1" } },
    })
  })

  it("reads nothing for a collection no relationship points at", async () => {
    const query = createQuery()

    await expect(
      runStep({ collection: "footer", id: "tfoot_1" }, query)
    ).resolves.toEqual([])
    expect(query.graph).not.toHaveBeenCalled()
  })
})
