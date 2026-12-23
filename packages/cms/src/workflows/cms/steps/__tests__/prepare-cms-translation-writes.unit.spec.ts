import type { TranslationWrites } from "../../../../lib/document"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import {
  type PrepareCmsTranslationWritesInput,
  prepareCmsTranslationWritesStep,
} from "../prepare-cms-translation-writes"
import { buildTestCmsContainer } from "./utils/build-test-cms-container"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

describe("prepareCmsTranslationWritesStep", () => {
  it("decides the writes over the live translations by the models of the collection's registry", async () => {
    const cms = buildTestCmsModule(buildTestConfig())
    const container = buildTestCmsContainer(cms)
    const invoke = prepareCmsTranslationWritesStep as unknown as (
      stepInput: PrepareCmsTranslationWritesInput,
      context: { container: typeof container }
    ) => Promise<{ output: TranslationWrites }>

    const { output } = await invoke(
      {
        collection: "post",
        rows: [{ id: "tpost_1", reference: "test_post" }],
        live: { tpost_1: { id: "trans_1", translations: { title: "Suppe" } } },
        writes: { tpost_1: { title: "Eintopf" } },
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
