import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import {
  type ValidateCmsVersionLocaleInput,
  validateCmsVersionLocaleStep,
} from "../validate-cms-version-locale"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step with the CMS module of the test config, whose base language is `en-US`.
 *
 * @param locale - The language of the history.
 * @returns The step's promise.
 */
const runStep = async (locale: string) => {
  const cmsService = buildTestCmsModule(buildTestConfig())
  const container = {
    resolve: jest.fn((name: string) => {
      if (name === CMS_MODULE) {
        return cmsService
      }
      throw new Error(`Unexpected dependency: ${name}`)
    }),
  }
  const invoke = validateCmsVersionLocaleStep as unknown as (
    input: ValidateCmsVersionLocaleInput,
    context: { container: typeof container }
  ) => Promise<unknown>

  return await invoke({ locale }, { container })
}

describe("validateCmsVersionLocaleStep", () => {
  it("takes a language other than the base, the store's or not", async () => {
    await expect(runStep("fr-FR")).resolves.toBeDefined()
  })

  it("refuses the base language", async () => {
    await expect(runStep("en-US")).rejects.toMatchObject({
      type: "invalid_data",
      message:
        '"en-US" is the base language. Its values are the document\'s own, so they have no translation.',
    })
  })
})
