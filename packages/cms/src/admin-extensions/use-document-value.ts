import { useContext, useRef, useSyncExternalStore } from "react"
import { isSameValue } from "../lib/field/admin-shared"
import { getDocumentSourceContext } from "./registry"
import type { DocumentValue } from "./types/document-value"

/**
 * Reads what `select` picks from the document of the CMS form the component sits in, and renders the
 * component again only when that pick changes, compared by content: a keystroke in another field renders
 * nothing. It reads and never writes; a component writes its own fields only.
 *
 * @param select - Picks a value from the document, its fields and its areas' blocks.
 * @returns The pick.
 * @throws When the component sits outside a CMS document form.
 *
 * @example
 * const title = useDocumentValue((document) => document.fields.title)
 */
export const useDocumentValue = <T>(
  select: (document: DocumentValue) => T
): T => {
  const source = useContext(getDocumentSourceContext())
  const lastPickRef = useRef<{ value: T }>()

  if (!source) {
    // A browser hook answers no HTTP request, and MedusaError would pull the framework into the Admin.
    // eslint-disable-next-line @medusajs/use-medusa-error-not-generic-error
    throw new Error("useDocumentValue runs inside a CMS document form only")
  }

  /**
   * Picks the value now, handing back the last pick while the content is the same, as
   * `useSyncExternalStore` asks of a snapshot.
   *
   * @returns The pick.
   */
  const getSnapshot = (): T => {
    const pick = select(source.getDocument())

    if (lastPickRef.current && isSameValue(lastPickRef.current.value, pick)) {
      return lastPickRef.current.value
    }

    lastPickRef.current = { value: pick }

    return pick
  }

  return useSyncExternalStore(source.subscribe, getSnapshot, getSnapshot)
}
