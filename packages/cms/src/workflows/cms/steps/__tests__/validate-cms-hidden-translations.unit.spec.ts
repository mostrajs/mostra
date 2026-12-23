import { MedusaError } from "@medusajs/framework/utils"
import type { TranslationWrites } from "../../../../lib/document"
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
const BASE_INPUT: Omit<ValidateCmsHiddenTranslationsInput, "writes"> = {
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
 * Runs the step on the post with the given writes.
 *
 * @param writes - What differs from writes that touch nothing.
 * @param hiddenFields - The hidden fields, the card's subtitle by default.
 * @returns The step's promise.
 */
const runStep = (
  writes: Partial<TranslationWrites>,
  hiddenFields = BASE_INPUT.hidden_fields
) => {
  const invoke = validateCmsHiddenTranslationsStep as unknown as (
    input: ValidateCmsHiddenTranslationsInput
  ) => Promise<unknown>

  return invoke({
    ...BASE_INPUT,
    hidden_fields: hiddenFields,
    writes: { create: [], update: [], delete: [], ...writes },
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
  ])("refuses %s of a row whose model hides a field", async (_case, writes) => {
    await expect(runStep(writes)).rejects.toMatchObject({
      type: MedusaError.Types.NOT_ALLOWED,
      message:
        "Settings > Translations hides fields this change would erase: test_card (subtitle). Show them there first.",
    })
  })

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
