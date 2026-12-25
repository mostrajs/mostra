import { addLazyComponent } from "../add-lazy-component"
import type { CustomFieldLoader } from "../../types/custom-field"

/**
 * Builds a loader that resolves to a component.
 *
 * @returns The loader.
 */
const buildLoader = (): CustomFieldLoader => async () => ({
  default: () => null,
})

describe("addLazyComponent", () => {
  it("gives one lazy component per loader", () => {
    const load = buildLoader()

    expect(addLazyComponent(load)).toBe(addLazyComponent(load))
  })

  it("gives another lazy component for another loader", () => {
    expect(addLazyComponent(buildLoader())).not.toBe(
      addLazyComponent(buildLoader())
    )
  })
})
