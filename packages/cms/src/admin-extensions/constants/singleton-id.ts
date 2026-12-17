/**
 * The word in place of a document's id in the address of a singleton's page:
 *
 * - `/cms/<route>/<collection>/${SINGLETON_ID}` - the page its sections share. It opens only when at least
 *   one section shares it.
 * - `/cms/<route>/<collection>/${SINGLETON_ID}/<section>` - the page of one section, by the section's `key`.
 *   It opens only for a section edited on a page of its own.
 *
 * Both addresses work before the singleton's first save, when it has no id yet. A host's widget builds
 * them with the constant, never with the word itself.
 */
export const SINGLETON_ID = "singleton"
