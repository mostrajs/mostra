import { ADMIN_EXTENSIONS_STORE_KEY } from "../registry"
import type {
  FieldComponent,
  FieldComponentLoader,
} from "../types/field-component"
import type { OptionsHook } from "../types/options-hook"
import type { RichTextEditorRegistration } from "../types/rich-text-editor"

/** A copy of the registry module of its own, as a second bundle would load it. */
type RegistryModule = typeof import("../registry")

/**
 * Loads the registry module as a fresh copy.
 *
 * @returns The new copy.
 */
const loadRegistryCopy = (): RegistryModule => {
  let copy: RegistryModule | undefined

  jest.isolateModules(() => {
    copy = require("../registry")
  })

  return copy!
}

/**
 * Builds an options hook that returns fixed options.
 *
 * @param label - The label of its one option.
 * @returns The hook.
 */
const buildHook =
  (label: string): OptionsHook =>
  () => ({
    options: [{ value: "id_1", label }],
    isPending: false,
    isError: false,
  })

/**
 * Builds a field component that draws its value as text.
 *
 * @returns The component.
 */
const buildComponent = (): FieldComponent => (props) =>
  String(Object.values(props.values)[0])

/**
 * Builds a loader that resolves to a component.
 *
 * @returns The loader.
 */
const buildLoader = (): FieldComponentLoader => ({
  load: async () => ({ default: buildComponent() }),
})

/**
 * Builds the registration of an editor.
 *
 * @returns The registration, with a format that reads nothing.
 */
const buildEditor = (): RichTextEditorRegistration => ({
  format: {
    parse: () => null,
    isDocument: () => false,
    isEmpty: () => true,
    findError: () => undefined,
    formatPlainText: () => "",
  },
  load: async () => ({ default: () => null }),
})

afterEach(() => {
  delete (globalThis as unknown as Record<symbol, unknown>)[
    ADMIN_EXTENSIONS_STORE_KEY
  ]
})

describe("the options hook registry", () => {
  it("finds a hook under the name it was registered with", () => {
    const registry = loadRegistryCopy()
    const hook = buildHook("Shirt")

    registry.defineOptionsHook("products", hook)

    expect(registry.findOptionsHook("products")).toBe(hook)
  })

  it("replaces a hook registered again under the same name", () => {
    const registry = loadRegistryCopy()
    const later = buildHook("Trousers")

    registry.defineOptionsHook("products", buildHook("Shirt"))
    registry.defineOptionsHook("products", later)

    expect(registry.findOptionsHook("products")).toBe(later)
  })

  it("finds nothing under a name no one registered", () => {
    expect(loadRegistryCopy().findOptionsHook("products")).toBeUndefined()
  })

  it("finds a hook registered through another copy of the module", () => {
    const hostCopy = loadRegistryCopy()
    const pluginCopy = loadRegistryCopy()
    const hook = buildHook("Shirt")

    hostCopy.defineOptionsHook("products", hook)

    expect(pluginCopy).not.toBe(hostCopy)
    expect(pluginCopy.findOptionsHook("products")).toBe(hook)
  })
})

describe("the plugin's names", () => {
  let consoleError: jest.SpyInstance

  beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    consoleError.mockRestore()
  })

  it("registers an options hook the plugin ships under its mostra: name", () => {
    const registry = loadRegistryCopy()
    const hook = buildHook("Shirt")

    registry.defineBuiltInOptionsHook("mostra:products", hook)

    expect(registry.findOptionsHook("mostra:products")).toBe(hook)
  })

  it("keeps the plugin's hook when a host registers its name afterwards, and says why", () => {
    const pluginCopy = loadRegistryCopy()
    const hostCopy = loadRegistryCopy()
    const pluginHook = buildHook("Shirt")

    pluginCopy.defineBuiltInOptionsHook("mostra:products", pluginHook)
    hostCopy.defineOptionsHook("mostra:products", buildHook("Trousers"))

    expect(pluginCopy.findOptionsHook("mostra:products")).toBe(pluginHook)
    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining('"mostra:products" is not registered')
    )
  })

  it("registers nothing when a host registers one of the plugin's names first", () => {
    const hostCopy = loadRegistryCopy()

    hostCopy.defineOptionsHook("mostra:products", buildHook("Trousers"))

    expect(hostCopy.findOptionsHook("mostra:products")).toBeUndefined()
    expect(consoleError).toHaveBeenCalledTimes(1)
  })

  it("registers no field component under one of the plugin's names", () => {
    const registry = loadRegistryCopy()

    registry.defineFieldComponent("mostra:picker", buildComponent())
    registry.defineFieldComponent("mostra:lazy-picker", buildLoader())

    expect(registry.findFieldComponent("mostra:picker")).toBeUndefined()
    expect(
      registry.findFieldComponentLoader("mostra:lazy-picker")
    ).toBeUndefined()
    expect(consoleError).toHaveBeenCalledTimes(2)
  })

  it("still registers a host's hook under a name of its own", () => {
    const registry = loadRegistryCopy()
    const hook = buildHook("Shirt")

    registry.defineOptionsHook("my-products", hook)

    expect(registry.findOptionsHook("my-products")).toBe(hook)
    expect(consoleError).not.toHaveBeenCalled()
  })
})

describe("the field component registry", () => {
  it("finds a component under the name it was registered with", () => {
    const registry = loadRegistryCopy()
    const component = buildComponent()

    registry.defineFieldComponent("product-picker", component)

    expect(registry.findFieldComponent("product-picker")).toBe(component)
  })

  it("replaces a component registered again under the same name", () => {
    const registry = loadRegistryCopy()
    const later = buildComponent()

    registry.defineFieldComponent("product-picker", buildComponent())
    registry.defineFieldComponent("product-picker", later)

    expect(registry.findFieldComponent("product-picker")).toBe(later)
  })

  it("finds nothing under a name no one registered", () => {
    expect(
      loadRegistryCopy().findFieldComponent("product-picker")
    ).toBeUndefined()
  })

  it("finds a component registered through another copy of the module", () => {
    const hostCopy = loadRegistryCopy()
    const pluginCopy = loadRegistryCopy()
    const component = buildComponent()

    hostCopy.defineFieldComponent("product-picker", component)

    expect(pluginCopy.findFieldComponent("product-picker")).toBe(component)
  })

  it("keeps an options hook and a component under one name apart", () => {
    const registry = loadRegistryCopy()
    const hook = buildHook("Shirt")
    const component = buildComponent()

    registry.defineOptionsHook("products", hook)
    registry.defineFieldComponent("products", component)

    expect(registry.findOptionsHook("products")).toBe(hook)
    expect(registry.findFieldComponent("products")).toBe(component)
  })

  it("adds components to a store an older copy created with options hooks alone", () => {
    const hook = buildHook("Shirt")
    const component = buildComponent()

    ;(globalThis as unknown as Record<symbol, unknown>)[
      ADMIN_EXTENSIONS_STORE_KEY
    ] = { optionsHooks: new Map([["products", hook]]) }

    const registry = loadRegistryCopy()

    registry.defineFieldComponent("product-picker", component)

    expect(registry.findOptionsHook("products")).toBe(hook)
    expect(registry.findFieldComponent("product-picker")).toBe(component)
  })
})

describe("the lazy field component registry", () => {
  it("finds a loader under the name it was registered with, and no component", () => {
    const registry = loadRegistryCopy()
    const loader = buildLoader()

    registry.defineFieldComponent("rich-text", loader)

    expect(registry.findFieldComponentLoader("rich-text")).toBe(loader)
    expect(registry.findFieldComponent("rich-text")).toBeUndefined()
  })

  it("replaces a component registered again as a loader, and a loader as a component", () => {
    const registry = loadRegistryCopy()
    const loader = buildLoader()
    const component = buildComponent()

    registry.defineFieldComponent("rich-text", buildComponent())
    registry.defineFieldComponent("rich-text", loader)

    expect(registry.findFieldComponent("rich-text")).toBeUndefined()
    expect(registry.findFieldComponentLoader("rich-text")).toBe(loader)

    registry.defineFieldComponent("rich-text", component)

    expect(registry.findFieldComponent("rich-text")).toBe(component)
    expect(registry.findFieldComponentLoader("rich-text")).toBeUndefined()
  })

  it("adds loaders to a store an older copy created without them", () => {
    const component = buildComponent()
    const loader = buildLoader()

    ;(globalThis as unknown as Record<symbol, unknown>)[
      ADMIN_EXTENSIONS_STORE_KEY
    ] = {
      optionsHooks: new Map(),
      components: new Map([["product-picker", component]]),
    }

    const registry = loadRegistryCopy()

    registry.defineFieldComponent("rich-text", loader)

    expect(registry.findFieldComponent("product-picker")).toBe(component)
    expect(registry.findFieldComponentLoader("rich-text")).toBe(loader)
  })

  it("hands every copy the same document and block place contexts", () => {
    const first = loadRegistryCopy()
    const second = loadRegistryCopy()

    expect(second.getDocumentSourceContext()).toBe(
      first.getDocumentSourceContext()
    )
    expect(second.getBlockPlaceContext()).toBe(first.getBlockPlaceContext())
  })
})

describe("the rich text editor registry", () => {
  it("finds an editor registered through another copy of the module", () => {
    const editorCopy = loadRegistryCopy()
    const pluginCopy = loadRegistryCopy()
    const editor = buildEditor()

    editorCopy.defineRichTextEditor("test-editor", editor)

    expect(pluginCopy.findRichTextEditor("test-editor")).toBe(editor)
  })

  it("replaces an editor registered again under the same name", () => {
    const registry = loadRegistryCopy()
    const later = buildEditor()

    registry.defineRichTextEditor("test-editor", buildEditor())
    registry.defineRichTextEditor("test-editor", later)

    expect(registry.findRichTextEditor("test-editor")).toBe(later)
  })

  it("finds nothing under a name no one registered", () => {
    expect(loadRegistryCopy().findRichTextEditor("test-editor")).toBeUndefined()
  })

  it("adds editors to a store an older copy created without them", () => {
    const editor = buildEditor()

    ;(globalThis as unknown as Record<symbol, unknown>)[
      ADMIN_EXTENSIONS_STORE_KEY
    ] = { optionsHooks: new Map(), components: new Map() }

    const registry = loadRegistryCopy()

    registry.defineRichTextEditor("test-editor", editor)

    expect(registry.findRichTextEditor("test-editor")).toBe(editor)
  })
})
