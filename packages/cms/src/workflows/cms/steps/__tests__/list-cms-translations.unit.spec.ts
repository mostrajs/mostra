import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { LiveTranslations } from "../../../../lib/document"
import {
  type ListCmsTranslationsInput,
  listCmsTranslationsStep,
} from "../list-cms-translations"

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
 * @param rows - The translations Query answers.
 * @returns The step's output, and Query's mock.
 */
const runStep = async (input: ListCmsTranslationsInput, rows: unknown[]) => {
  const query = { graph: jest.fn(async () => ({ data: rows })) }
  const container = {
    resolve: jest.fn((name: string) => {
      if (name === ContainerRegistrationKeys.QUERY) {
        return query
      }
      throw new Error(`Unexpected dependency: ${name}`)
    }),
  }
  const invoke = listCmsTranslationsStep as unknown as (
    stepInput: ListCmsTranslationsInput,
    context: { container: typeof container }
  ) => Promise<{ output: LiveTranslations }>

  return { output: (await invoke(input, { container })).output, query }
}

describe("listCmsTranslationsStep", () => {
  it("reads the rows' translations in the language, keyed by row id, each with its record's id", async () => {
    const { output, query } = await runStep(
      { reference_ids: ["tpost_1", "tcard_1", "tcard_2"], locale: "de-DE" },
      [
        {
          id: "trans_1",
          reference_id: "tpost_1",
          translations: { title: "Suppe" },
        },
        { id: "trans_2", reference_id: "tcard_1", translations: null },
      ]
    )

    expect(output).toEqual({
      tpost_1: { id: "trans_1", translations: { title: "Suppe" } },
      tcard_1: { id: "trans_2", translations: {} },
    })
    expect(query.graph).toHaveBeenCalledWith({
      entity: "translation",
      fields: ["id", "reference_id", "translations"],
      filters: {
        reference_id: ["tpost_1", "tcard_1", "tcard_2"],
        locale_code: "de-DE",
      },
    })
  })

  it("reads nothing for no rows", async () => {
    const { output, query } = await runStep(
      { reference_ids: [], locale: "de-DE" },
      []
    )

    expect(output).toEqual({})
    expect(query.graph).not.toHaveBeenCalled()
  })
})
