import { MedusaError } from "@medusajs/framework/utils"
import {
  type ValidateCmsRestoreInput,
  validateCmsRestoreStep,
} from "../validate-cms-restore"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

const invoke = validateCmsRestoreStep as unknown as (
  input: ValidateCmsRestoreInput
) => Promise<unknown>

describe("validateCmsRestoreStep", () => {
  it("lets a version of the base through", async () => {
    await expect(invoke({ version: { locale: null } })).resolves.toBeDefined()
  })

  it("refuses a language's version", async () => {
    await expect(
      invoke({ version: { locale: "de-DE" } })
    ).rejects.toMatchObject({ type: MedusaError.Types.NOT_ALLOWED })
  })
})
