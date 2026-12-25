import { ADMIN_EXTENSIONS_STORE_KEY } from "../../../admin-extensions/registry"
import { BUILT_IN_OPTIONS_HOOKS } from "../../../lib/field/admin-shared/constants/built-in-options-hooks"

// The hooks call the dashboard and the Admin's SDK, which a unit test does not load.
jest.mock("../options-hooks/use-product-options", () => ({
  useProductOptions: jest.fn(),
}))
jest.mock("../options-hooks/use-product-category-options", () => ({
  useProductCategoryOptions: jest.fn(),
}))

/** The registry module a test reads the registered hooks from. */
type RegistryModule = typeof import("../../../admin-extensions/registry")

/** What one load of the registration gives a test. */
type Registration = {
  registry: RegistryModule
  /** The mocked hooks the registration saw, from the same module registry. */
  hooks: { products: unknown; productCategories: unknown }
}

/**
 * Loads the registration module, which registers on load, with the registry and the mocked hooks of
 * the same isolated module registry.
 *
 * @returns The registry copy and the hooks.
 */
const loadRegistration = (): Registration => {
  let registration: Registration | undefined

  jest.isolateModules(() => {
    require("../register-extensions")
    registration = {
      registry: require("../../../admin-extensions/registry"),
      hooks: {
        products: require("../options-hooks/use-product-options")
          .useProductOptions,
        productCategories:
          require("../options-hooks/use-product-category-options")
            .useProductCategoryOptions,
      },
    }
  })

  return registration!
}

afterEach(() => {
  delete (globalThis as unknown as Record<symbol, unknown>)[
    ADMIN_EXTENSIONS_STORE_KEY
  ]
})

describe("the plugin's extensions", () => {
  it("registers a hook under every built-in name the server accepts", () => {
    const { registry } = loadRegistration()

    for (const name of BUILT_IN_OPTIONS_HOOKS) {
      expect(registry.findOptionsHook(name)).toEqual(expect.any(Function))
    }
  })

  it("registers the products hook and the product categories hook under their names", () => {
    const { registry, hooks } = loadRegistration()

    expect(registry.findOptionsHook("mostra:products")).toBe(hooks.products)
    expect(registry.findOptionsHook("mostra:product-categories")).toBe(
      hooks.productCategories
    )
  })
})
