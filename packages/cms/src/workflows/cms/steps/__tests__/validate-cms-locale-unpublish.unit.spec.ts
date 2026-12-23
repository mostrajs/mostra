import { MedusaError } from "@medusajs/framework/utils"
import {
  type ValidateCmsLocaleUnpublishInput,
  validateCmsLocaleUnpublishStep,
} from "../validate-cms-locale-unpublish"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

const invoke = validateCmsLocaleUnpublishStep as unknown as (
  input: ValidateCmsLocaleUnpublishInput
) => Promise<unknown>

describe("validateCmsLocaleUnpublishStep", () => {
  it("lets a language the store answers through", async () => {
    await expect(
      invoke({
        locale: "de-DE",
        live: { tpost_1: { id: "trans_1", translations: { title: "Suppe" } } },
      })
    ).resolves.toBeDefined()
  })

  it("refuses a language with nothing live", async () => {
    await expect(invoke({ locale: "de-DE", live: {} })).rejects.toMatchObject({
      type: MedusaError.Types.NOT_ALLOWED,
      message: '"de-DE" has no translation in the store.',
    })
  })
})
