import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import {
  type PrepareCmsRemovedRowsInput,
  prepareCmsRemovedRowsStep,
} from "../prepare-cms-removed-rows"
import { buildTestCmsContainer } from "./utils/build-test-cms-container"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

describe("prepareCmsRemovedRowsStep", () => {
  it("lists the rows the write removed by the collection's registry", async () => {
    const cmsService = buildTestCmsModule(buildTestConfig())
    const container = buildTestCmsContainer(cmsService)
    const invoke = prepareCmsRemovedRowsStep as unknown as (
      stepInput: PrepareCmsRemovedRowsInput,
      context: { container: typeof container }
    ) => Promise<{ output: string[] }>

    const { output } = await invoke(
      {
        collection: "post",
        before: {
          id: "tpost_1",
          sections: [{ id: "timgtx_1", mostra_block_type: "image_text" }],
        },
        after: { id: "tpost_1", sections: [] },
      },
      { container }
    )

    expect(output).toEqual(["timgtx_1"])
  })
})
