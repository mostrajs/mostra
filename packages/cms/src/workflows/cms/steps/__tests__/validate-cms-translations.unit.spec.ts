import { MedusaError } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { CmsLocalization } from "../../types/localization"
import {
  type ValidateCmsTranslationsInput,
  validateCmsTranslationsStep,
} from "../validate-cms-translations"
import { buildTestCmsContainer } from "./utils/build-test-cms-container"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { DocumentSchemaMode } from "../../../../lib/document/admin-shared/constants/document-schema-mode"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

const LOCALIZATION: CmsLocalization = {
  default_locale: "en-US",
  store_locales: ["en-US", "de-DE"],
  translatable_fields: { test_post: ["title"] },
  hidden_fields: {},
}

/**
 * Runs the step on the post with the given translations.
 *
 * @param translations - The translations a save sends.
 * @param localization - Medusa's translation settings.
 * @param mode - Which of the host's rules run, those of a save by default.
 * @returns The step's promise.
 */
const runStep = (
  translations: Record<string, Record<string, unknown>>,
  localization: CmsLocalization = LOCALIZATION,
  mode: ValidateCmsTranslationsInput["mode"] = DocumentSchemaMode.SHAPE
) => {
  const cmsService = buildTestCmsModule(buildTestConfig())
  const container = buildTestCmsContainer(cmsService)
  const invoke = validateCmsTranslationsStep as unknown as (
    stepInput: ValidateCmsTranslationsInput,
    context: { container: typeof container }
  ) => Promise<unknown>

  return invoke(
    {
      collection: "post",
      document: { id: "tpost_1", title: "Soup" },
      rows: [{ id: "tpost_1", reference: "test_post" }],
      translations,
      localization,
      mode,
    },
    { container }
  )
}

describe("validateCmsTranslationsStep", () => {
  it("lets translations that fit the document through", async () => {
    await expect(
      runStep({ tpost_1: { title: "Suppe" } })
    ).resolves.toBeDefined()
  })

  it("refuses a field Medusa's translation settings do not list, one line per field", async () => {
    const error = await runStep(
      { tpost_1: { title: "Suppe" }, tgone_1: { title: "Weg" } },
      { ...LOCALIZATION, translatable_fields: {} }
    ).catch((caught: MedusaError) => caught)

    expect(error).toBeInstanceOf(MedusaError)
    expect((error as MedusaError).type).toBe(MedusaError.Types.INVALID_DATA)
    expect((error as MedusaError).message.split("\n")).toHaveLength(2)
  })

  it("refuses a value the host's rule of a save refuses", async () => {
    await expect(runStep({ tpost_1: { title: "Ab" } })).rejects.toMatchObject({
      type: MedusaError.Types.INVALID_DATA,
      message: "mostra_translations.tpost_1.title: Use at least 3 characters",
    })
  })

  it("lets a value that passes the host's rules of a publish through at a publish", async () => {
    await expect(
      runStep(
        { tpost_1: { title: "Suppe" } },
        LOCALIZATION,
        DocumentSchemaMode.PUBLISH
      )
    ).resolves.toBeDefined()
  })
})
