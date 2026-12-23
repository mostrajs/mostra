import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import {
  type CmsTranslationDraft,
  type PrepareCmsTranslationDraftInput,
  prepareCmsTranslationDraftStep,
} from "../prepare-cms-translation-draft"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

const DOCUMENT = {
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text: "Hallo" }] },
    ],
  },
}

const ROWS = [
  { id: "tpost_1", reference: "test_post" },
  { id: "timgtx_1", reference: "test_image_text" },
]

/**
 * Runs the step with the CMS module of the test config.
 *
 * @param input - What the step reads besides the collection and the rows.
 * @returns The draft.
 */
const runStep = async (
  input: Omit<PrepareCmsTranslationDraftInput, "collection" | "rows">
) => {
  const cms = buildTestCmsModule(buildTestConfig())
  const container = {
    resolve: jest.fn((name: string) => {
      if (name === CMS_MODULE) {
        return cms
      }
      throw new Error(`Unexpected dependency: ${name}`)
    }),
  }
  const invoke = prepareCmsTranslationDraftStep as unknown as (
    stepInput: PrepareCmsTranslationDraftInput,
    context: { container: typeof container }
  ) => Promise<{ output: CmsTranslationDraft }>

  return (
    await invoke({ collection: "post", rows: ROWS, ...input }, { container })
  ).output
}

describe("prepareCmsTranslationDraftStep", () => {
  it("starts from the live translations when no draft waits, a rich text as its document", async () => {
    const draft = await runStep({
      live: {
        timgtx_1: {
          id: "trans_1",
          translations: { body: JSON.stringify(DOCUMENT) },
        },
      },
      draft: null,
      submitted: { tpost_1: { title: "Suppe" } },
    })

    expect(draft).toEqual({
      start: { timgtx_1: { body: DOCUMENT } },
      translations: {
        tpost_1: { title: "Suppe" },
        timgtx_1: { body: DOCUMENT },
      },
    })
  })

  it("starts from the waiting draft, not from what is live", async () => {
    const draft = await runStep({
      live: { tpost_1: { id: "trans_1", translations: { title: "Live" } } },
      draft: { tpost_1: { title: "Entwurf" } },
    })

    expect(draft).toEqual({
      start: { tpost_1: { title: "Entwurf" } },
      translations: { tpost_1: { title: "Entwurf" } },
    })
  })

  it("leaves out a field the save clears", async () => {
    const draft = await runStep({
      live: {},
      draft: { tpost_1: { title: "Entwurf" } },
      submitted: { tpost_1: { title: "" } },
    })

    expect(draft.translations).toEqual({})
  })
})
