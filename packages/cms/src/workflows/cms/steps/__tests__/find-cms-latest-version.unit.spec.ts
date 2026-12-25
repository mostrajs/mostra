import { CMS_MODULE } from "../../../../modules/cms"
import { VERSION_COLUMNS } from "../../constants/version-columns"
import {
  type FindCmsLatestVersionInput,
  findCmsLatestVersionStep,
} from "../find-cms-latest-version"
import type { CmsVersionRecord } from "../../types/version-record"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step against a `cms` service holding the given versions.
 *
 * @param rows - The versions the list answers.
 * @param input - The step's input, past the post and its document.
 * @returns The step's output, and the service's list method, to assert on.
 */
const runStep = async (
  rows: Partial<CmsVersionRecord>[],
  input: Partial<FindCmsLatestVersionInput> = {}
) => {
  const listMostraCmsVersions = jest.fn(async () => rows)
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return { listMostraCmsVersions }
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = findCmsLatestVersionStep as unknown as (
    stepInput: FindCmsLatestVersionInput,
    context: { container: typeof container }
  ) => Promise<{ output: CmsVersionRecord | undefined }>
  const { output } = await invoke(
    { collection: "post", document_id: "tpost_1", locale: null, ...input },
    { container }
  )

  return { output, listMostraCmsVersions }
}

describe("findCmsLatestVersionStep", () => {
  it("reads the latest version of the stream, without its snapshot", async () => {
    const version = { id: "cmsver_2", version: 2, latest: true }
    const { output, listMostraCmsVersions } = await runStep([version])

    expect(output).toEqual(version)
    expect(listMostraCmsVersions).toHaveBeenCalledWith(
      {
        collection: "post",
        document_id: "tpost_1",
        locale: null,
        latest: true,
      },
      { select: VERSION_COLUMNS, take: 1 }
    )
  })

  it("reads a language's latest version with its snapshot when asked for", async () => {
    const { listMostraCmsVersions } = await runStep([], {
      locale: "de-DE",
      with_snapshot: true,
    })

    expect(listMostraCmsVersions).toHaveBeenCalledWith(
      expect.objectContaining({ locale: "de-DE" }),
      { select: [...VERSION_COLUMNS, "snapshot"], take: 1 }
    )
  })

  it("returns none for a stream without versions", async () => {
    const { output } = await runStep([])

    expect(output).toBeUndefined()
  })
})
