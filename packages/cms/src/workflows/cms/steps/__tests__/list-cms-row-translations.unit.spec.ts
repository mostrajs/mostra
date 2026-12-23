import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  type ListCmsRowTranslationsInput,
  listCmsRowTranslationsStep,
} from "../list-cms-row-translations"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step with a Query that answers the given translations.
 *
 * @param input - The step's input.
 * @param withModule - Whether the Translation module is registered.
 * @returns The step's output, and Query's mock.
 */
const runStep = async (
  input: ListCmsRowTranslationsInput,
  withModule = true
) => {
  const query = {
    graph: jest.fn(async () => ({
      data: [{ id: "trans_1" }, { id: "trans_2" }],
    })),
  }
  const container = {
    resolve: jest.fn((name: string) => {
      if (name === ContainerRegistrationKeys.QUERY) {
        return query
      }
      if (name === Modules.TRANSLATION) {
        return withModule ? {} : undefined
      }
      throw new Error(`Unexpected dependency: ${name}`)
    }),
  }
  const invoke = listCmsRowTranslationsStep as unknown as (
    stepInput: ListCmsRowTranslationsInput,
    context: { container: typeof container }
  ) => Promise<{ output: string[] }>

  return { output: (await invoke(input, { container })).output, query }
}

describe("listCmsRowTranslationsStep", () => {
  it("reads the ids of the rows' translations in every language", async () => {
    const { output, query } = await runStep({
      reference_ids: ["tcgrid_1", "tcard_1"],
    })

    expect(output).toEqual(["trans_1", "trans_2"])
    expect(query.graph).toHaveBeenCalledWith({
      entity: "translation",
      fields: ["id"],
      filters: { reference_id: ["tcgrid_1", "tcard_1"] },
    })
  })

  it.each([
    ["no rows", { reference_ids: [] }, true],
    ["no Translation module", { reference_ids: ["tcard_1"] }, false],
  ])("reads nothing with %s", async (_case, input, withModule) => {
    const { output, query } = await runStep(input, withModule)

    expect(output).toEqual([])
    expect(query.graph).not.toHaveBeenCalled()
  })
})
