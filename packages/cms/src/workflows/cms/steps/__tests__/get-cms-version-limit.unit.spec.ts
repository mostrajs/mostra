import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { getCmsVersionLimitStep } from "../get-cms-version-limit"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step with a container holding the CMS module.
 *
 * @param maxPerDocument - The config's limit; none when left out.
 * @returns The limit the step reads.
 */
const runStep = async (maxPerDocument?: number): Promise<number> => {
  const config = buildTestConfig()

  if (maxPerDocument !== undefined) {
    config.versions = { maxPerDocument }
  }

  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(config)
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = getCmsVersionLimitStep as unknown as (
    input: void,
    context: { container: typeof container }
  ) => Promise<{ output: number }>

  return (await invoke(undefined, { container })).output
}

describe("getCmsVersionLimitStep", () => {
  it("reads the config's limit", async () => {
    expect(await runStep(3)).toBe(3)
  })

  it("keeps 50 versions when the config sets no limit", async () => {
    expect(await runStep()).toBe(50)
  })
})
