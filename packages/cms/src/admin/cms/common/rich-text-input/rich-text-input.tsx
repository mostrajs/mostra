import { Suspense } from "react"
import {
  ExtensionErrorBoundary,
  type ManagerFormInputProps,
} from "@mostrajs/admin-ui"
import { findRichTextEditor } from "../../../../admin-extensions/registry"
import { useAdminTranslation } from "../../../hooks/use-admin-translation"
import { EditorPlaceholder } from "./editor-placeholder"
import type { RichTextInputSettings } from "./types/rich-text-input-settings"
import { addLazyEditor } from "./utils/add-lazy-editor"

type RichTextInputProps = ManagerFormInputProps

/**
 * The input of a `richtext` field: the editor registered under the name in the field's settings. The editor is
 * imported when the field is first shown, so a form without rich text never loads one. A message shows in its
 * place while it loads, when it throws or fails to load, and when no editor has the name. The rest of the form
 * keeps its changes, and the field keeps its value.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const RichTextInput = ({
  config,
  ...inputProps
}: RichTextInputProps) => {
  const { t } = useAdminTranslation()
  // `buildFieldConfig` sets the settings of every `richtext` field.
  const { editor: name, editorSettings } =
    config.settings as RichTextInputSettings
  const editor = findRichTextEditor(name)

  if (!editor) {
    return (
      <EditorPlaceholder
        message={t("documents.form.richText.unavailable", { name })}
      />
    )
  }

  const Editor = addLazyEditor(editor.load)
  const editorConfig = { ...config, settings: editorSettings }

  return (
    <ExtensionErrorBoundary
      key={name}
      extensionName={name}
      fallback={
        <EditorPlaceholder message={t("documents.form.richText.failed")} />
      }
    >
      <Suspense
        fallback={
          <EditorPlaceholder message={t("documents.form.richText.loading")} />
        }
      >
        <Editor {...inputProps} config={editorConfig} />
      </Suspense>
    </ExtensionErrorBoundary>
  )
}
