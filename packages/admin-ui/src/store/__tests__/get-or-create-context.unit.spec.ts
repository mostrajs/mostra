import { CONTEXT_STORE_KEY } from "../get-or-create-context"

type StoreModule = typeof import("../get-or-create-context")
type FormLockModule =
  typeof import("../../manager-form-fields/hooks/use-form-lock")

/**
 * Loads a module as a fresh copy, as a second version of the package would load it.
 *
 * @param load - Requires the module.
 * @returns The new copy.
 */
const loadCopy = <TModule>(load: () => TModule): TModule => {
  let copy: TModule | undefined

  jest.isolateModules(() => {
    copy = load()
  })

  return copy!
}

/**
 * Loads a fresh copy of the store.
 *
 * @returns The new copy.
 */
const loadStoreCopy = (): StoreModule =>
  loadCopy(() => require("../get-or-create-context"))

afterEach(() => {
  delete (globalThis as unknown as Record<symbol, unknown>)[CONTEXT_STORE_KEY]
})

describe("getOrCreateContext", () => {
  it("gives two copies of the module the same context under one name", () => {
    const first = loadStoreCopy()
    const second = loadStoreCopy()

    expect(second).not.toBe(first)
    expect(second.getOrCreateContext("formLock", false)).toBe(
      first.getOrCreateContext("formLock", false)
    )
  })

  it("keeps contexts of different names apart", () => {
    const store = loadStoreCopy()

    expect(store.getOrCreateContext("formLock", false)).not.toBe(
      store.getOrCreateContext("mediaFields", null)
    )
  })

  it("gives the form lock of one copy of the package to the fields of another", () => {
    const loadFormLockCopy = (): FormLockModule =>
      loadCopy(() => require("../../manager-form-fields/hooks/use-form-lock"))

    expect(loadFormLockCopy().FormLockContext).toBe(
      loadFormLockCopy().FormLockContext
    )
  })
})
