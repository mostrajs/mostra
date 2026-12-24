import {
  type PrepareCmsOldVersionsInput,
  prepareCmsOldVersionsStep,
} from "../prepare-cms-old-versions"
import type { CmsVersionRecord } from "../../types/version-record"
import { DocumentStatus } from "../../../../lib/collection"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds a document's versions, newest first.
 *
 * @param statuses - Each version's status, newest first; the newest is the latest.
 * @returns The versions, numbered down from their count.
 */
const buildVersions = (statuses: CmsVersionRecord["status"][]) =>
  statuses.map(
    (status, index) =>
      ({
        id: `cmsver_${statuses.length - index}`,
        version: statuses.length - index,
        status,
        latest: index === 0,
      }) as CmsVersionRecord
  )

/**
 * Runs the step with a version limit.
 *
 * @param versions - The document's versions, newest first.
 * @param limit - How many versions a document keeps.
 * @returns The ids the step picks.
 */
const runStep = async (versions: CmsVersionRecord[], limit: number) => {
  const invoke = prepareCmsOldVersionsStep as unknown as (
    stepInput: PrepareCmsOldVersionsInput
  ) => Promise<{ output: string[] }>

  return (await invoke({ versions, limit })).output
}

describe("prepareCmsOldVersionsStep", () => {
  it("keeps every version within the limit", async () => {
    expect(
      await runStep(
        buildVersions([
          DocumentStatus.DRAFT,
          DocumentStatus.PUBLISHED,
          DocumentStatus.DRAFT,
        ]),
        50
      )
    ).toEqual([])
  })

  it("picks the oldest over the limit, never the latest published", async () => {
    const versions = buildVersions([
      DocumentStatus.DRAFT,
      DocumentStatus.DRAFT,
      DocumentStatus.DRAFT,
      DocumentStatus.PUBLISHED,
      DocumentStatus.DRAFT,
    ])

    expect(await runStep(versions, 2)).toEqual(["cmsver_3", "cmsver_1"])
  })
})
