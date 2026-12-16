import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../lib/collection/types/collection"
import { prepareRegistry } from "../../../../lib/registry/prepare-registry"
import { pickChangedScopes } from "../../common/utils/pick-changed-scopes"
import { pickFormSections } from "../../common/utils/pick-form-sections"
import {
  buildEditDefaults,
  buildEditSchema,
  buildUpdatePayload,
} from "../config"

/**
 * Prepares the test FAQ, a singleton, as the Admin receives it: its required title in one section, and
 * its questions, at least one, in another.
 *
 * @returns The collection.
 */
const faqCollection = (): ClientCollection => {
  const config = buildTestConfig()
  const faq = config.collections.find(({ slug }) => slug === "faq")!
  faq.admin = {
    ...faq.admin,
    sections: [
      { key: "heading", label: "Heading", fields: ["title"] },
      { key: "list", label: "List", fields: [], areas: ["questions"] },
    ],
  }
  faq.areas!.questions.minRows = 1
  const registry = prepareRegistry(config)

  return {
    ...registry.collections.faq,
    blocks: Object.values(registry.blocks),
    maxDepth: registry.maxDepth,
  } as unknown as ClientCollection
}

const stored = {
  id: "faq_1",
  title: "Help",
  questions: [{ id: "tip_1", mostra_block_type: "tip", text: "Ships today" }],
}

describe("the form of one section of a document", () => {
  it("starts from the section's fields alone", () => {
    const heading = pickFormSections(faqCollection(), ["heading"])

    expect(buildEditDefaults(heading, stored)).toEqual({
      document: { title: "Help" },
    })
  })

  it("starts from the section's areas alone", () => {
    const list = pickFormSections(faqCollection(), ["list"])

    expect(Object.keys(buildEditDefaults(list, stored).document)).toEqual([
      "questions",
    ])
  })

  it("passes without a required field of another section", () => {
    const list = pickFormSections(faqCollection(), ["list"])
    const values = buildEditDefaults(list, {
      questions: stored.questions,
    })

    expect(buildEditSchema(list, "shape").safeParse(values).success).toBe(true)
  })

  it("passes without the blocks an area of another section needs", () => {
    const heading = pickFormSections(faqCollection(), ["heading"])
    const values = buildEditDefaults(heading, { title: "Help" })

    expect(buildEditSchema(heading, "publish").safeParse(values).success).toBe(
      true
    )
  })

  it("refuses its own required field left empty", () => {
    const heading = pickFormSections(faqCollection(), ["heading"])
    const result = buildEditSchema(heading, "shape").safeParse(
      buildEditDefaults(heading, null)
    )

    expect(result.error?.issues.map(({ path }) => path)).toEqual([
      ["document", "title"],
    ])
  })

  it("creates the document with the section's fields alone", () => {
    const heading = pickFormSections(faqCollection(), ["heading"])
    const defaults = buildEditDefaults(heading, null).document
    const values = { ...defaults, title: "Help" }

    expect(
      buildEditSchema(heading, "shape").parse({
        document: pickChangedScopes(heading, values, defaults, {}),
      })
    ).toEqual({ document: { title: "Help" } })
  })

  it("updates the document with the section's fields alone", () => {
    const heading = pickFormSections(faqCollection(), ["heading"])
    const defaults = buildEditDefaults(heading, stored).document
    const values = { ...defaults, title: "Questions" }

    expect(
      buildUpdatePayload(pickChangedScopes(heading, values, defaults, {}), null)
    ).toEqual({ title: "Questions", mostra_base_version: null })
  })
})
