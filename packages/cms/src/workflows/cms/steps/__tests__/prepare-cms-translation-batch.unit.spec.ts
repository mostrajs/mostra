import type { TranslationBatch } from "../../../../lib/document"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import {
  type PrepareCmsTranslationBatchInput,
  prepareCmsTranslationBatchStep,
} from "../prepare-cms-translation-batch"
import { buildTestCmsContainer } from "./utils/build-test-cms-container"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

describe("prepareCmsTranslationBatchStep", () => {
  it("decides the batch over the live translations by the models of the collection's registry", async () => {
    const cmsService = buildTestCmsModule(buildTestConfig())
    const container = buildTestCmsContainer(cmsService)
    const invoke = prepareCmsTranslationBatchStep as unknown as (
      stepInput: PrepareCmsTranslationBatchInput,
      context: { container: typeof container }
    ) => Promise<{ output: TranslationBatch }>

    const { output } = await invoke(
      {
        collection: "post",
        rows: [{ id: "tpost_1", reference: "test_post" }],
        live: { tpost_1: { id: "trans_1", translations: { title: "Suppe" } } },
        translations: { tpost_1: { title: "Eintopf" } },
        locale: "de-DE",
      },
      { container }
    )

    expect(output).toEqual({
      create: [],
      update: [{ id: "trans_1", translations: { title: "Eintopf" } }],
      delete: [],
    })
    expect(container.resolve).toHaveBeenCalledWith(CMS_MODULE)
  })
})
