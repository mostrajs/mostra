import { Modules } from "@medusajs/framework/utils"
import {
  type DeleteCmsCacheInput,
  deleteCmsCacheStep,
} from "../delete-cms-cache"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds the Caching Module with the method the step calls.
 *
 * @returns The module.
 */
const createCaching = () => ({
  clear: jest.fn(async (_input: { tags: string[] }) => undefined),
})

/**
 * Runs the step.
 *
 * @param tags - The tags to clear.
 * @param caching - The Caching Module, or `undefined` for an app without one.
 * @returns Nothing; the test reads the module's calls.
 */
const runStep = async (
  tags: string[],
  caching: ReturnType<typeof createCaching> | undefined
): Promise<void> => {
  const container = {
    resolve: jest.fn(
      (registrationName: string, options?: { allowUnregistered?: boolean }) => {
        if (registrationName === Modules.CACHING) {
          if (!caching && !options?.allowUnregistered) {
            throw new Error("The Caching Module is not registered")
          }
          return caching
        }
        throw new Error(`Unexpected dependency: ${registrationName}`)
      }
    ),
  }
  const invoke = deleteCmsCacheStep as unknown as (
    stepInput: DeleteCmsCacheInput,
    context: { container: typeof container }
  ) => Promise<unknown>

  await invoke({ tags }, { container })
}

describe("deleteCmsCacheStep", () => {
  it("clears the tags it is given, in one call", async () => {
    const caching = createCaching()

    await runStep(["updated:tpost_1", "TestPost:list:*"], caching)

    expect(caching.clear).toHaveBeenCalledTimes(1)
    expect(caching.clear).toHaveBeenCalledWith({
      tags: ["updated:tpost_1", "TestPost:list:*"],
    })
  })

  it("makes no call without tags", async () => {
    const caching = createCaching()

    await runStep([], caching)

    expect(caching.clear).not.toHaveBeenCalled()
  })

  it("does nothing in an app without the Caching Module", async () => {
    await expect(
      runStep(["TestPost:list:*"], undefined)
    ).resolves.toBeUndefined()
  })
})
