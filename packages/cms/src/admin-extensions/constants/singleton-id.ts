/**
 * The word in place of a document's id in the address of a singleton edited on its page:
 * `/cms/<route>/<collection>/${SINGLETON_ID}`. The address holds before the singleton's first save, when
 * it has no id yet. A host's widget builds the address with it, never with the word itself.
 */
export const SINGLETON_ID = "singleton"
