import { buildTestConfig } from "../../../__tests__/fixtures"
import type { EditMode } from "../../../config/admin-shared/types/edit-mode"
import { prepareEditMode } from "../prepare-edit-mode"

const PATH = 'collection "page"'

/**
 * Builds a collection's config with the given edit mode.
 *
 * @param edit - The config's `admin.edit`, of any value, as a JS config can give it.
 * @param singleton - Whether the collection is a singleton.
 * @returns The config.
 */
const buildConfig = (edit?: EditMode | null, singleton?: true) => {
  const { admin, ...config } = buildTestConfig().collections[0]

  return {
    ...config,
    singleton,
    drafts: false,
    areas: {},
    admin: { sections: admin.sections, edit: edit as EditMode },
  }
}

describe("prepareEditMode", () => {
  it("fills in a page for a list and a drawer for a singleton", () => {
    expect(prepareEditMode(buildConfig(), PATH)).toBe("page")
    expect(prepareEditMode(buildConfig(undefined, true), PATH)).toBe("drawer")
  })

  it("keeps the mode the config gives", () => {
    expect(prepareEditMode(buildConfig("drawer"), PATH)).toBe("drawer")
    expect(prepareEditMode(buildConfig("page", true), PATH)).toBe("page")
  })

  it("refuses null in place of filling in the default", () => {
    expect(() => prepareEditMode(buildConfig(null), PATH)).toThrow(
      'collection "page": admin "edit" needs "page" or "drawer"'
    )
  })
})
