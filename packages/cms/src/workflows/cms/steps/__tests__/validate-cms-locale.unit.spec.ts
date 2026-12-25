import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import type { CmsLocalization } from "../../types/localization"
import {
  type ValidateCmsLocaleInput,
  validateCmsLocaleStep,
} from "../validate-cms-locale"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/** The test store: English as the base language, German and Polish besides. */
const LOCALIZATION: CmsLocalization = {
  default_locale: "en-US",
  store_locales: ["en-US", "de-DE", "pl-PL"],
  translatable_fields: { test_post: ["title"] },
  hidden_fields: {},
}

/**
 * Runs the step with the CMS module of the test config.
 *
 * @param input - What differs from a German check of the post collection.
 * @returns The step's promise.
 */
const runStep = async (input: Partial<ValidateCmsLocaleInput> = {}) => {
  const cmsService = buildTestCmsModule(buildTestConfig())
  const container = {
    resolve: jest.fn((name: string) => {
      if (name === CMS_MODULE) {
        return cmsService
      }
      throw new Error(`Unexpected dependency: ${name}`)
    }),
  }
  const invoke = validateCmsLocaleStep as unknown as (
    stepInput: ValidateCmsLocaleInput,
    context: { container: typeof container }
  ) => Promise<unknown>

  return await invoke(
    {
      collection: "post",
      locale: "de-DE",
      localization: LOCALIZATION,
      ...input,
    },
    { container }
  )
}

describe("validateCmsLocaleStep", () => {
  it("takes a locale of the store in a collection with a translatable field", async () => {
    await expect(runStep()).resolves.toBeDefined()
  })

  it("takes a collection whose only translatable field is a block's", async () => {
    const localization = {
      ...LOCALIZATION,
      translatable_fields: { test_card: ["title"] },
    }

    await expect(runStep({ localization })).resolves.toBeDefined()
  })

  it("refuses the base language", async () => {
    await expect(runStep({ locale: "en-US" })).rejects.toMatchObject({
      type: "invalid_data",
      message:
        '"en-US" is the base language. Its values are the document\'s own, so they have no translation.',
    })
  })

  it("refuses a locale the store does not list", async () => {
    await expect(runStep({ locale: "fr-FR" })).rejects.toMatchObject({
      type: "invalid_data",
      message:
        '"fr-FR" is not one of the store\'s locales. Add it in Settings > Store to translate into it.',
    })
  })

  it("refuses a collection whose translation settings list no field, as with the module off", async () => {
    const localization = { ...LOCALIZATION, translatable_fields: {} }

    await expect(runStep({ localization })).rejects.toMatchObject({
      type: "invalid_data",
      message: "This collection has no field to translate.",
    })
  })
})
