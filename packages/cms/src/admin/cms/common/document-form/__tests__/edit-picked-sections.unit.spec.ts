import { buildTestConfig } from "../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared/types/collection"
import { pickChangedScopes } from "../utils/pick-changed-scopes"
import { pickFormSections } from "../utils/pick-form-sections"
import { buildEditDefaults } from "../utils/build-edit-defaults"
import { buildEditSchema } from "../utils/build-edit-schema"
import { buildUpdatePayload } from "../utils/build-update-payload"
import { buildClientCollection } from "../../../../../lib/__tests__/utils/build-client-collection"

/**
 * Prepares the test FAQ, a singleton, as the Admin receives it: its required title in one section, and
 * its questions in another.
 *
 * @returns The collection.
 */
const buildFaqCollection = (): ClientCollection => {
  const config = buildTestConfig()
  const faq = config.collections.find(({ slug }) => slug === "faq")!
  faq.admin = {
    ...faq.admin,
    sections: [
      { key: "heading", label: "Heading", fields: ["title"] },
      { key: "list", label: "List", fields: [], areas: ["questions"] },
    ],
  }

  return buildClientCollection(config, "faq")
}

const stored = {
  id: "faq_1",
  title: "Help",
  questions: [{ id: "tip_1", mostra_block_type: "tip", text: "Ships today" }],
}

describe("the form of one section of a document", () => {
  it("starts from the section's fields alone", () => {
    const heading = pickFormSections(buildFaqCollection(), ["heading"])

    expect(buildEditDefaults(heading, stored)).toEqual({
      document: { title: "Help" },
    })
  })

  it("starts from the section's areas alone", () => {
    const list = pickFormSections(buildFaqCollection(), ["list"])

    expect(Object.keys(buildEditDefaults(list, stored).document)).toEqual([
      "questions",
    ])
  })

  it("passes without a required field of another section", () => {
    const list = pickFormSections(buildFaqCollection(), ["list"])
    const values = buildEditDefaults(list, {
      questions: stored.questions,
    })

    expect(buildEditSchema(list).safeParse(values).success).toBe(true)
  })

  it("refuses its own required field left empty", () => {
    const heading = pickFormSections(buildFaqCollection(), ["heading"])
    const result = buildEditSchema(heading).safeParse(
      buildEditDefaults(heading, null)
    )

    expect(result.error?.issues.map(({ path }) => path)).toEqual([
      ["document", "title"],
    ])
  })

  it("creates the document with the section's fields alone", () => {
    const heading = pickFormSections(buildFaqCollection(), ["heading"])
    const defaults = buildEditDefaults(heading, null).document
    const values = { ...defaults, title: "Help" }

    expect(
      buildEditSchema(heading).parse({
        document: pickChangedScopes(heading, values, defaults, {}),
      })
    ).toEqual({ document: { title: "Help" } })
  })

  it("updates the document with the section's fields alone", () => {
    const heading = pickFormSections(buildFaqCollection(), ["heading"])
    const defaults = buildEditDefaults(heading, stored).document
    const values = { ...defaults, title: "Questions" }

    expect(
      buildUpdatePayload(pickChangedScopes(heading, values, defaults, {}), null)
    ).toEqual({ title: "Questions", mostra_base_version: null })
  })
})
