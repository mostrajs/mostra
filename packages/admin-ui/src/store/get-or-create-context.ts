import { type Context, createContext } from "react"

/**
 * Where the contexts are kept on `globalThis`. Two plugins of one Admin can load two copies of this
 * package, of different versions too. React tells contexts apart by the object, so a context cannot be a
 * variable of the module: a provider of one copy would not reach the fields of the other. `Symbol.for`
 * gives every copy the same key from the same text.
 *
 * The text is a contract between the versions of this package. It stays the same while the store's shape
 * and the value of each context do. A change that a copy of an older version cannot read gives the key a
 * new suffix (`@mostrajs/admin-ui@2`), so the copies keep contexts of their own. A new context is not such
 * a change, and neither is a new optional key of a value.
 */
export const CONTEXT_STORE_KEY = Symbol.for("@mostrajs/admin-ui")

/** The contexts of the package, each by its name. */
type ContextStore = Map<string, Context<unknown>>

/**
 * Finds the store of the contexts, created on first use.
 *
 * @returns The one store every copy of this module shares.
 */
const getOrCreateStore = (): ContextStore => {
  const holder = globalThis as unknown as Record<
    symbol,
    ContextStore | undefined
  >

  return (holder[CONTEXT_STORE_KEY] ??= new Map())
}

/**
 * Finds the context under a name, created on first use, so every copy of this package provides and reads
 * the same one.
 *
 * @param name - The context's name, unique in the package.
 * @param defaultValue - What the context gives outside its provider. The copy that creates it sets it.
 * @returns The context.
 */
export const getOrCreateContext = <TValue>(
  name: string,
  defaultValue: TValue
): Context<TValue> => {
  const store = getOrCreateStore()
  const stored = store.get(name) as Context<TValue> | undefined

  if (stored) {
    return stored
  }

  const context = createContext(defaultValue)

  store.set(name, context as Context<unknown>)

  return context
}
