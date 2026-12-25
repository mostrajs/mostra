import {
  createContext,
  type MutableRefObject,
  type ReactNode,
  useContext,
  useMemo,
} from "react"
import type { UseFormReturn } from "react-hook-form"
import { getDocumentSourceContext } from "../../../../admin-extensions/registry"
import {
  FieldInputsProvider,
  FormLockContext,
} from "../../../components/manager-form-fields"
import { RichTextField } from "../../../components/manager-form-fields/fields/richtext-field"
import { FieldType } from "../../../../lib/config/admin-shared"
import { useIsDocumentBusy } from "../../../hooks/use-is-document-busy"
import type { ClientCollection } from "../../../../lib/collection/admin-shared"
import { useScopeRecheck } from "../hooks/use-scope-recheck"
import type { DocumentFormValues } from "../types/document-form"
import { buildDocumentValue } from "../document-form/utils/build-document-value"
import type { ValidationScope } from "../../../../lib/layout/admin-shared"
import type { DocumentError } from "../../../../lib/document/admin-shared"
import type { DocumentSource } from "../../../../admin-extensions/types/document-source"

/** The inputs a document form adds to the toolkit's. */
const ADDED_INPUTS = { [FieldType.RICHTEXT]: RichTextField }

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
  autoFilledRef: MutableRefObject<Record<string, string>>
  /**
   * Picks the fields the live validation checks out of the form's, or `undefined` for none. Left out,
   * as in the create form, it checks every field.
   */
  pickCheckedFields?: (
    fields: Record<string, unknown>
  ) => Record<string, unknown> | undefined
  /**
   * The validation scopes a save of the form takes empty or complete, such as a tab with `validationScope`.
   * The create form has none, as a create is checked whole.
   */
  optionalScopes: ValidationScope[]
  /** Called with whether a unique field's current value is taken. */
  onTakenChange: (column: string, taken: boolean) => void
  /** Called with the server errors the live validation shows now. */
  onServerErrorsChange: (errors: DocumentError[]) => void
}

type DocumentFormProviderProps = Omit<
  DocumentFormContextValue,
  "optionalScopes"
> & {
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
 * Hands a document form's fields and its live validation the form, the collection, the edited document's id,
 * and what the live checks share. Every value is stable across the form's renders, so the fields reading it
 * render only when one of them changes. It checks the errors of an optional validation scope again when the
 * scope changes. It also hands a host's components the whole document, the form's values over the stored
 * ones. They read it through the context of `useDocumentValue`, which every copy of `admin-extensions`
 * shares.
 *
 * It adds the input of a `richtext` field, which the toolkit does not have.
 *
 * It locks the fields and the blocks while an action on a document runs, such as a save or a publish. So
 * nothing the editor does meets the answer halfway.
 *
 * @param props - The form, the collection, the edited document's id and the values the form wrote. Then the
 * callbacks for taken values and server errors, the whole collection, the stored values, and the form's
 * content.
 */
export const DocumentFormProvider = ({
  form,
  collection,
  documentId,
  autoFilledRef,
  pickCheckedFields,
  onTakenChange,
  onServerErrorsChange,
  wholeCollection,
  storedValues,
  children,
}: DocumentFormProviderProps) => {
  const contextValue = useMemo(
    () => ({
      form,
      collection,
      documentId,
      autoFilledRef,
      pickCheckedFields,
      // Only a form that checks the changed scopes alone saves a scope apart from the rest.
      optionalScopes: pickCheckedFields
        ? collection.validationScopes.filter(({ optional }) => optional)
        : [],
      onTakenChange,
      onServerErrorsChange,
    }),
    [
      form,
      collection,
      documentId,
      autoFilledRef,
      pickCheckedFields,
      onTakenChange,
      onServerErrorsChange,
    ]
  )

  useScopeRecheck(form, contextValue.optionalScopes)

  const isBusy = useIsDocumentBusy()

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
  const DocumentSourceContext = getDocumentSourceContext()

  return (
    <DocumentFormContext.Provider value={contextValue}>
      <DocumentSourceContext.Provider value={documentSource}>
        <FormLockContext.Provider value={isBusy}>
          <FieldInputsProvider inputs={ADDED_INPUTS}>
            {children}
          </FieldInputsProvider>
        </FormLockContext.Provider>
      </DocumentSourceContext.Provider>
    </DocumentFormContext.Provider>
  )
}

/**
 * Reads what the fields of the document form the component sits in share.
 *
 * @returns The form, the collection, the edited document's id and the values the form wrote. Also the
 * optional validation scopes, and the callbacks for taken values and server errors.
 * @throws When the component sits outside a `DocumentFormProvider`.
 */
export const useDocumentForm = (): DocumentFormContextValue => {
  const context = useContext(DocumentFormContext)

  if (!context) {
    throw new Error("A document field must sit inside a DocumentFormProvider")
  }

  return context
}
