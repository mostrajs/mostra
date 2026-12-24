import { MedusaError } from "@medusajs/framework/utils"
import {
  type ValidateCmsLocalePublishInput,
  validateCmsLocalePublishStep,
} from "../validate-cms-locale-publish"
import { DocumentStatus } from "../../../../lib/collection"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

const invoke = validateCmsLocalePublishStep as unknown as (
  input: ValidateCmsLocalePublishInput
) => Promise<unknown>

describe("validateCmsLocalePublishStep", () => {
  it("lets a language with a draft through", async () => {
    await expect(
      invoke({
        locale: "de-DE",
        latest_version: {
          version: 2,
          status: DocumentStatus.DRAFT,
          created_by: null,
        },
      })
    ).resolves.toBeDefined()
  })

  it.each([
    [
      "a published latest version",
      { version: 2, status: DocumentStatus.PUBLISHED, created_by: null },
    ],
    ["no version", undefined],
  ])("refuses %s", async (_case, latest) => {
    await expect(
      invoke({ locale: "de-DE", latest_version: latest })
    ).rejects.toMatchObject({
      type: MedusaError.Types.NOT_ALLOWED,
      message: '"de-DE" has no draft to publish.',
    })
  })
})
