import { type Context, createContext } from "react"
import type {
  AnyFieldComponent,
  FieldComponentLoader,
} from "./types/field-component"
import type { OptionsHook } from "./types/options-hook"
import type { RichTextEditorRegistration } from "./types/rich-text-editor"
import type { DocumentSource } from "./types/document-source"
import type { BlockPlaceLevel } from "./types/block-place"
import { ADMIN_REGISTRATION_PREFIX } from "../lib/field/admin-shared"
import { LOG_PREFIX } from "../shared/message/constants/log-prefix"

/**
 * Where the store sits on `globalThis`. The plugin's Admin and a host's Admin load this module as two
 * copies - the plugin's from its source or its bundle, the host's from the compiled package - so the
 * store cannot be a variable of the module, and `Symbol.for` gives both copies the same key from the
 * same text. The package's name keeps the key apart from any other code in the Admin.
 *
 * The text is a contract between the plugin and a host built against another version of it: it stays
 * the same while the store's shape does. A change to that shape gives the key a new suffix
 * (`.../admin-extensions@2`), so that copies of two versions keep stores of their own instead of
 * reading each other's. A new map or context is not such a change: each copy creates the ones it knows
 * when they are missing, so a store an older copy created takes the new one and keeps the older one's
 * entries.
 */
export const ADMIN_EXTENSIONS_STORE_KEY = Symbol.for(
  "@mostrajs/cms/admin-extensions"
)

/** The entries a host registers, one map per kind, each by the name a config gives. */
type AdminExtensionStore = {
  optionsHooks: Map<string, OptionsHook>
  components: Map<string, AnyFieldComponent>
  /** Kept apart from `components`, so a copy of this module that knows no loader never renders one. */
  lazyComponents: Map<string, FieldComponentLoader>
  richTextEditors: Map<string, RichTextEditorRegistration>
  /**
   * The document form a component sits in, provided by the plugin's Admin. One context object for every
   * copy of this module, as React tells contexts apart by the object.
   */
  documentContext: Context<DocumentSource | null>
  /** The place of the block a component sits in, provided by the plugin's Admin. */
  blockPlaceContext: Context<BlockPlaceLevel[] | undefined>
}

/**
 * Returns the store, created on first use, with each map it lacks added: a store an older copy of this
 * module created holds only the maps that copy knew.
 *
 * @returns The one store every copy of this module shares.
 */
const getOrCreateStore = (): AdminExtensionStore => {
  const holder = globalThis as unknown as Record<
    symbol,
    Partial<AdminExtensionStore> | undefined
  >
  const store = (holder[ADMIN_EXTENSIONS_STORE_KEY] ??= {})

  store.optionsHooks ??= new Map()
  store.components ??= new Map()
  store.lazyComponents ??= new Map()
  store.richTextEditors ??= new Map()
  store.documentContext ??= createContext<DocumentSource | null>(null)
  store.blockPlaceContext ??= createContext<BlockPlaceLevel[] | undefined>(
    undefined
  )

  return store as AdminExtensionStore
}

/**
 * Says whether a name belongs to the plugin, which a host cannot register.
 *
 * @param name - The name a host registers.
 * @returns `true` when the name starts with the plugin's prefix.
 */
const isPluginName = (name: string): boolean =>
  name.startsWith(ADMIN_REGISTRATION_PREFIX)

/**
 * Logs that a host's registration of one of the plugin's names is ignored. A log, not a throw: a throw
 * would stop the host's extension module and lose every registration after it.
 *
 * @param name - The name the host tried to register.
 */
const reportReservedName = (name: string): void => {
  console.error(
    `${LOG_PREFIX} "${name}" is not registered: names starting with "${ADMIN_REGISTRATION_PREFIX}" belong to the plugin. Register your own under a name of your own.`
  )
}

/**
 * Registers a hook that gives the options of every field whose config names it as
 * `options: { hook: name }`. A second registration of a name replaces the first. A name starting with
 * `mostra:` belongs to the plugin, so it is not registered. Call it from a file the Admin runs at boot:
 * the host's `src/admin/cell-renderers.tsx`, or a file it imports.
 *
 * @param name - The name a field's config gives.
 * @param useOptions - The hook.
 *
 * @example
 * defineOptionsHook("products", useProductOptions)
 */
export const defineOptionsHook = (
  name: string,
  useOptions: OptionsHook
): void => {
  if (isPluginName(name)) {
    reportReservedName(name)
    return
  }

  getOrCreateStore().optionsHooks.set(name, useOptions)
}

/**
 * Registers an options hook the plugin ships, under a name starting with `mostra:`, which
 * `defineOptionsHook` refuses. Only the plugin's own Admin calls it: the entry a host imports does not
 * export it.
 *
 * @param name - The name a field's config gives, one of the plugin's.
 * @param useOptions - The hook.
 */
export const defineBuiltInOptionsHook = (
  name: string,
  useOptions: OptionsHook
): void => {
  getOrCreateStore().optionsHooks.set(name, useOptions)
}

/**
 * Finds the options hook registered under a name.
 *
 * @param name - The name a field's config gives.
 * @returns The hook, or `undefined` when no one registered the name.
 */
export const findOptionsHook = (name: string): OptionsHook | undefined =>
  getOrCreateStore().optionsHooks.get(name)

/**
 * Registers a component that edits the fields of every layout node naming it, as
 * `{ type: "component", component: name, fields }`: a loader that imports it when a form first shows
 * such a node, the default way, or the component itself, for a small one. A second registration of a
 * name replaces the first, of either kind. A name starting with `mostra:` belongs to the plugin, so it
 * is not registered. Call it from a file the Admin runs at boot, as for an options hook.
 *
 * @param name - The name a layout node gives.
 * @param component - The component, or its loader.
 *
 * @example
 * // The default way: the component's module is imported when a form first shows it.
 * defineFieldComponent("category-product-picker", {
 *   load: () =>
 *     import("./category-product-picker").then((module) => ({
 *       default: module.CategoryProductPicker,
 *     })),
 * })
 *
 * @example
 * // A small component, given as it is, shows at once.
 * defineFieldComponent("color-swatch", ColorSwatch)
 */
export const defineFieldComponent = (
  name: string,
  component: AnyFieldComponent | FieldComponentLoader
): void => {
  if (isPluginName(name)) {
    reportReservedName(name)
    return
  }

  const store = getOrCreateStore()

  if (typeof component === "function") {
    store.components.set(name, component)
    store.lazyComponents.delete(name)
  } else {
    store.lazyComponents.set(name, component)
    store.components.delete(name)
  }
}

/**
 * Finds the field component registered under a name.
 *
 * @param name - The name a layout node gives.
 * @returns The component, or `undefined` when no one registered the name.
 */
export const findFieldComponent = (
  name: string
): AnyFieldComponent | undefined => getOrCreateStore().components.get(name)

/**
 * Finds the loader of the field component registered lazily under a name.
 *
 * @param name - The name a layout node gives.
 * @returns The loader, or `undefined` when no one registered the name lazily.
 */
export const findFieldComponentLoader = (
  name: string
): FieldComponentLoader | undefined =>
  getOrCreateStore().lazyComponents.get(name)

/**
 * Registers the Admin's part of a rich text editor, under the name the editor has in the config. A second
 * registration of a name replaces the first. An editor's package calls it from a file the Admin runs at boot,
 * such as the plugin's `src/admin/i18n/index.ts`.
 *
 * @param name - The `name` of the editor the config gets.
 * @param editor - The editor's format, and the loader of its input.
 *
 * @example
 * defineRichTextEditor("lexical", {
 *   format: lexicalFormat,
 *   load: () => import("./editor"),
 * })
 */
export const defineRichTextEditor = (
  name: string,
  editor: RichTextEditorRegistration
): void => {
  getOrCreateStore().richTextEditors.set(name, editor)
}

/**
 * Finds the rich text editor registered under a name.
 *
 * @param name - The name a field gives in `editor`.
 * @returns The editor, or `undefined` when no one registered the name.
 */
export const findRichTextEditor = (
  name: string
): RichTextEditorRegistration | undefined =>
  getOrCreateStore().richTextEditors.get(name)

/**
 * Finds the context that hands a component the document form it sits in.
 *
 * @returns The context every copy of this module shares.
 */
export const getDocumentSourceContext = (): Context<DocumentSource | null> =>
  getOrCreateStore().documentContext

/**
 * Finds the context that hands a component the place of the block it sits in.
 *
 * @returns The context every copy of this module shares.
 */
export const getBlockPlaceContext = (): Context<
  BlockPlaceLevel[] | undefined
> => getOrCreateStore().blockPlaceContext
