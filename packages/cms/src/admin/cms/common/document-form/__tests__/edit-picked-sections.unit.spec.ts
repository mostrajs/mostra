import { buildTestConfig } from "../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared/types/collection"
import { pickChangedScopes } from "../utils/pick-changed-scopes"
import { pickFormSections } from "../utils/pick-form-sections"
import { buildEditDefaults } from "../utils/build-edit-defaults"
import { buildEditSchema } from "../utils/build-edit-schema"
import { buildUpdatePayload } from "../utils/build-update-payload"
import { buildClientCollection } from "../../../../../lib/__tests__/utils/build-client-collection"

/**
 * Prepares the test footer, a singleton, as the Admin receives it: its required title in one section,
 * and its columns in another.
 *
 * @returns The collection.
 */
const buildFooterCollection = (): ClientCollection => {
  const config = buildTestConfig()
  const footer = config.collections.find(({ slug }) => slug === "footer")!
  footer.admin = {
    ...footer.admin,
    sections: [
      { key: "heading", label: "Heading", fields: ["title"] },
      { key: "list", label: "List", fields: [], areas: ["columns"] },
    ],
  }

  return buildClientCollection(config, "footer")
}

const stored = {
  id: "tfoot_1",
  title: "Help",
  columns: [{ id: "tcard_1", mostra_block_type: "card", title: "Ships today" }],
}

describe("the form of one section of a document", () => {
  it("starts from the section's fields alone", () => {
    const heading = pickFormSections(buildFooterCollection(), ["heading"])

    expect(buildEditDefaults(heading, stored)).toEqual({
      document: { title: "Help" },
    })
  })

  it("starts from the section's areas alone", () => {
    const list = pickFormSections(buildFooterCollection(), ["list"])

    expect(Object.keys(buildEditDefaults(list, stored).document)).toEqual([
      "columns",
    ])
  })

  it("passes without a required field of another section", () => {
    const list = pickFormSections(buildFooterCollection(), ["list"])
    const values = buildEditDefaults(list, {
      columns: stored.columns,
    })

    expect(buildEditSchema(list).safeParse(values).success).toBe(true)
  })

  it("refuses its own required field left empty", () => {
    const heading = pickFormSections(buildFooterCollection(), ["heading"])
    const result = buildEditSchema(heading).safeParse(
      buildEditDefaults(heading, null)
    )

    expect(result.error?.issues.map(({ path }) => path)).toEqual([
      ["document", "title"],
    ])
  })

  it("creates the document with the section's fields alone", () => {
    const heading = pickFormSections(buildFooterCollection(), ["heading"])
    const defaults = buildEditDefaults(heading, null).document
    const values = { ...defaults, title: "Help" }

    expect(
      buildEditSchema(heading).parse({
        document: pickChangedScopes(heading, values, defaults, {}),
      })
    ).toEqual({ document: { title: "Help" } })
  })

  it("updates the document with the section's fields alone", () => {
    const heading = pickFormSections(buildFooterCollection(), ["heading"])
    const defaults = buildEditDefaults(heading, stored).document
    const values = { ...defaults, title: "Contact" }

    expect(
      buildUpdatePayload(pickChangedScopes(heading, values, defaults, {}), null)
    ).toEqual({ title: "Contact", mostra_base_version: null })
  })
})
