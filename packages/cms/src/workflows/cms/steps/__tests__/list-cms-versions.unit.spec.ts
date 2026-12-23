import { CMS_MODULE } from "../../../../modules/cms"
import {
  type ListCmsVersionsInput,
  type ListCmsVersionsOutput,
  listCmsVersionsStep,
} from "../list-cms-versions"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step against a `cms` service whose list answers nothing.
 *
 * @param input - The step's input, past the post and its document.
 * @returns The service's list method, to assert on.
 */
const runStep = async (input: Partial<ListCmsVersionsInput> = {}) => {
  const listAndCountMostraCmsVersions = jest.fn(async () => [[], 0])
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return { listAndCountMostraCmsVersions }
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = listCmsVersionsStep as unknown as (
    stepInput: ListCmsVersionsInput,
    context: { container: typeof container }
  ) => Promise<{ output: ListCmsVersionsOutput }>

  await invoke(
    {
      collection: "post",
      document_id: "tpost_1",
      locale: null,
      ...input,
    } as ListCmsVersionsInput,
    { container }
  )

  return listAndCountMostraCmsVersions.mock.calls[0] as unknown as [
    Record<string, unknown>,
    { select: string[]; take?: number; skip?: number },
  ]
}

describe("listCmsVersionsStep", () => {
  it("reads every version of the base stream newest first, without snapshots", async () => {
    const [filters, config] = await runStep()

    expect(filters).toEqual({
      collection: "post",
      document_id: "tpost_1",
      locale: null,
    })
    expect(config).toMatchObject({ order: { version: "DESC" } })
    expect(config.select).not.toContain("snapshot")
    expect(config).not.toHaveProperty("take")
  })

  it("reads the latest version with its snapshot", async () => {
    const [filters, config] = await runStep({
      latest: true,
      with_snapshot: true,
    })

    expect(filters).toMatchObject({ latest: true })
    expect(config.select).toContain("snapshot")
  })

  it("reads the versions of a language's stream", async () => {
    const [filters] = await runStep({ locale: "de-DE" })

    expect(filters).toEqual({
      collection: "post",
      document_id: "tpost_1",
      locale: "de-DE",
    })
  })

  it("reads the versions of every stream when asked for", async () => {
    const [filters] = await runStep({
      locale: undefined,
      every_locale: true,
    } as Partial<ListCmsVersionsInput>)

    expect(filters).toEqual({ collection: "post", document_id: "tpost_1" })
  })

  it("reads one page when a limit is given", async () => {
    const [, config] = await runStep({ limit: 20, offset: 40 })

    expect(config).toMatchObject({ take: 20, skip: 40 })
  })
})
