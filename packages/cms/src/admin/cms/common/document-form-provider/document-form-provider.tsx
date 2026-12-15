import {
  createContext,
  type MutableRefObject,
  type ReactNode,
  useContext,
  useMemo,
} from "react"
import type { UseFormReturn } from "react-hook-form"
import { getDocumentContext } from "../../../../admin-extensions/registry"
import type { ClientCollection } from "../../../../lib/collection/types/collection"
import type { DocumentFormValues } from "../types/document-form"
import { buildDocumentValue } from "../utils/build-document-value"
import type { DocumentError } from "../../../../lib/document/types/document-errors"
import type { DocumentSource } from "../../../../admin-extensions/types/document-source"

/** What the fields of one document form share. */
type DocumentFormContextValue = {
  form: UseFormReturn<DocumentFormValues>
  /** The collection, reduced to the sections the form edits. */
  collection: ClientCollection
  /**
   * The document being edited, whose own unique values are not taken. With it, a slug whose field has
   * `lockOnEdit` stays locked until the editor unlocks it.
   */
  documentId?: string
  /** Per field, the value the form wrote itself last, shared by the slug fill and the check. */
  autoFilled: MutableRefObject<Record<string, string>>
  /**
   * Picks the fields the live validation checks out of the form's, or `undefined` for none. Left out,
   * as in the create form, it checks every field.
   */
  pickCheckedFields?: (
    fields: Record<string, unknown>
  ) => Record<string, unknown> | undefined
  /** Called with whether a unique field's current value is taken. */
  onTakenChange: (column: string, taken: boolean) => void
  /** Called with the server errors the live validation shows now. */
  onServerErrorsChange: (errors: DocumentError[]) => void
}

type DocumentFormProviderProps = DocumentFormContextValue & {
  /** The collection with every section, which `useDocumentValue` reads the document by. */
  wholeCollection: ClientCollection
  /**
   * The values of the stored document in the form's shape, which `useDocumentValue` reads for the
   * sections the form does not show. Left out for a new document.
   */
  storedValues?: Record<string, unknown>
  children: ReactNode
}

const DocumentFormContext = createContext<DocumentFormContextValue | null>(null)

/**
 * Hands a document form's fields and its live validation the form, the collection, the edited document's
 * id, and what the live checks share. Every value is stable across the form's renders, so the fields reading it render only
 * when one of them changes. It also hands a host's components the whole document, the form's values
 * over the stored ones, through the context `useDocumentValue` reads, which every copy of
 * `admin-extensions` shares.
 *
 * @param props - The form, the collection, the edited document's id, the values the form wrote, the
 * callbacks for taken values and server errors, the whole collection, the stored values, and the form's
 * content.
 */
export const DocumentFormProvider = ({
  form,
  collection,
  documentId,
  autoFilled,
  pickCheckedFields,
  onTakenChange,
  onServerErrorsChange,
  wholeCollection,
  storedValues,
  children,
}: DocumentFormProviderProps) => {
  const value = useMemo(
    () => ({
      form,
      collection,
      documentId,
      autoFilled,
      pickCheckedFields,
      onTakenChange,
      onServerErrorsChange,
    }),
    [
      form,
      collection,
      documentId,
      autoFilled,
      pickCheckedFields,
      onTakenChange,
      onServerErrorsChange,
    ]
  )

  const documentSource = useMemo<DocumentSource>(
    () => ({
      subscribe: (onChange) =>
        form.subscribe({
          formState: { values: true },
          callback: () => onChange(),
        }),
      getDocument: () =>
        buildDocumentValue(
          wholeCollection,
          form.getValues("document"),
          storedValues
        ),
    }),
    [form, wholeCollection, storedValues]
  )
  const DocumentContext = getDocumentContext()

  return (
    <DocumentFormContext.Provider value={value}>
      <DocumentContext.Provider value={documentSource}>
        {children}
      </DocumentContext.Provider>
    </DocumentFormContext.Provider>
  )
}

/**
 * Reads what the fields of the document form the component sits in share.
 *
 * @returns The form, the collection, the edited document's id, the values the form wrote, and the
 * callbacks for taken values and server errors.
 * @throws When the component sits outside a `DocumentFormProvider`.
 */
export const useDocumentForm = (): DocumentFormContextValue => {
  const context = useContext(DocumentFormContext)

  if (!context) {
    throw new Error("A document field must sit inside a DocumentFormProvider")
  }

  return context
}
