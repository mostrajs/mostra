import { lazy, Suspense } from "react"
import { ExtensionErrorBoundary } from "../../extension-error-boundary"
import { useManagerFormFieldsTranslation } from "../../hooks/use-manager-form-fields-translation"
import type { ManagerFormInputProps } from "../types/input-props"
import { EditorPlaceholder } from "./editor-placeholder"

type RichTextFieldProps = ManagerFormInputProps

// The only way into Lexical: the editor and Lexical load as their own chunk when a field first shows.
const RichTextEditor = lazy(() => import("./richtext-editor"))

/**
 * The input of a `richtext` field: a Lexical editor bound to the form's value, a serialized document.
 * The editor and Lexical are imported when the field is first shown, so a form without one never loads
 * them. An editor that throws, on a document Lexical cannot read or a chunk that fails to load, shows a
 * message in its place; the rest of the form keeps its changes, and the field keeps its value.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const RichTextField = (props: RichTextFieldProps) => {
  const { t } = useManagerFormFieldsTranslation()

  return (
    <ExtensionErrorBoundary
      extensionName="rich text editor"
      fallback={<EditorPlaceholder message={t("richText.failed")} />}
    >
      <Suspense
        fallback={<EditorPlaceholder message={t("richText.loading")} />}
      >
        <RichTextEditor {...props} />
      </Suspense>
    </ExtensionErrorBoundary>
  )
}
