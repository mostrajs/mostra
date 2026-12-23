import { MedusaError } from "@medusajs/framework/utils"
import type { TranslationBatch } from "../../../../lib/document"
import {
  type ValidateCmsHiddenTranslationsInput,
  validateCmsHiddenTranslationsStep,
} from "../validate-cms-hidden-translations"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/** A post with two card blocks, the post and the first card translated. */
const BASE_INPUT: Omit<
  ValidateCmsHiddenTranslationsInput,
  "translation_batch"
> = {
  rows: [
    { id: "tpost_1", reference: "test_post" },
    { id: "tcard_1", reference: "test_card" },
    { id: "tcard_2", reference: "test_card" },
  ],
  live: {
    tpost_1: { id: "trans_post", translations: { title: "Suppe" } },
    tcard_1: { id: "trans_card", translations: { title: "Karte" } },
  },
  hidden_fields: { test_card: ["subtitle"] },
}

/**
 * Runs the step on the post with the given batch.
 *
 * @param translationBatch - What differs from a batch that touches nothing.
 * @param hiddenFields - The hidden fields, the card's subtitle by default.
 * @returns The step's promise.
 */
const runStep = (
  translationBatch: Partial<TranslationBatch>,
  hiddenFields = BASE_INPUT.hidden_fields
) => {
  const invoke = validateCmsHiddenTranslationsStep as unknown as (
    input: ValidateCmsHiddenTranslationsInput
  ) => Promise<unknown>

  return invoke({
    ...BASE_INPUT,
    hidden_fields: hiddenFields,
    translation_batch: {
      create: [],
      update: [],
      delete: [],
      ...translationBatch,
    },
  })
}

describe("validateCmsHiddenTranslationsStep", () => {
  it("lets an update of a row whose model hides nothing through", async () => {
    await expect(
      runStep({ update: [{ id: "trans_post", translations: { title: "X" } }] })
    ).resolves.toBeDefined()
  })

  it("lets a create through, as it has nothing to erase", async () => {
    await expect(
      runStep({
        create: [
          {
            reference_id: "tcard_2",
            reference: "test_card",
            locale_code: "de-DE",
            translations: { title: "Zwei" },
          },
        ],
      })
    ).resolves.toBeDefined()
  })

  it.each([
    ["an update", { update: [{ id: "trans_card", translations: {} }] }],
    ["a delete", { delete: ["trans_card"] }],
  ])(
    "refuses %s of a row whose model hides a field",
    async (_case, translationBatch) => {
      await expect(runStep(translationBatch)).rejects.toMatchObject({
        type: MedusaError.Types.NOT_ALLOWED,
        message:
          "Settings > Translations hides fields this change would erase: test_card (subtitle). Show them there first.",
      })
    }
  )

  it("names each model once, with every field it hides", async () => {
    await expect(
      runStep(
        { delete: ["trans_post", "trans_card"] },
        {
          test_post: ["title", "excerpt"],
          test_card: ["subtitle"],
        }
      )
    ).rejects.toMatchObject({
      message:
        "Settings > Translations hides fields this change would erase: test_post (title, excerpt), test_card (subtitle). Show them there first.",
    })
  })
})
