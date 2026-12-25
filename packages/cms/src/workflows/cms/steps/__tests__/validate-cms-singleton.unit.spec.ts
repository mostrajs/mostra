import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type ValidateCmsSingletonInput,
  validateCmsSingletonStep,
} from "../validate-cms-singleton"
import { SingletonOperation } from "../../constants/singleton-operation"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step against the test config.
 *
 * @param input - The step's input.
 * @returns What the step resolves to.
 */
const runStep = async (input: ValidateCmsSingletonInput) => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = validateCmsSingletonStep as unknown as (
    input: ValidateCmsSingletonInput,
    context: { container: typeof container }
  ) => Promise<{ output: void }>

  return invoke(input, { container })
}

describe("validateCmsSingletonStep", () => {
  it.each([
    ["a create", { operation: SingletonOperation.CREATE, count: 3 }],
    ["a delete", { operation: SingletonOperation.DELETE }],
  ] as const)("passes %s in a list collection", async (_name, operation) => {
    await expect(
      runStep({ collection: "post_tag", ...operation })
    ).resolves.toMatchObject({ output: undefined })
  })

  it("passes the first create in a singleton", async () => {
    await expect(
      runStep({
        collection: "site_settings",
        operation: SingletonOperation.CREATE,
        count: 0,
      })
    ).resolves.toMatchObject({ output: undefined })
  })

  it("refuses a create in a singleton that holds its document", async () => {
    await expect(
      runStep({
        collection: "site_settings",
        operation: SingletonOperation.CREATE,
        count: 1,
      })
    ).rejects.toMatchObject({
      type: "not_allowed",
      message:
        "This collection holds one document, which already exists. Edit it instead.",
    })
  })

  it("refuses a delete in a singleton", async () => {
    await expect(
      runStep({
        collection: "site_settings",
        operation: SingletonOperation.DELETE,
      })
    ).rejects.toMatchObject({
      type: "not_allowed",
      message:
        "This collection holds one document, which cannot be deleted. Edit it instead.",
    })
  })
})
