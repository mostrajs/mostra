import {
  buildConfigError,
  type PreparedRichTextEditor,
  type RichTextEditor,
} from "../../config"
import { prepareRichTextEditor } from "./prepare-rich-text-editor"

/**
 * Prepares the editor of a `richtext` field: its own, or the config's.
 *
 * @param editor - The field's `editor`, or nothing to take the config's.
 * @param rootEditor - The config's editor, or nothing when the config has none.
 * @param place - The field's place, for error messages.
 * @returns The editor.
 * @throws When neither the field nor the config has an editor, or the field's own cannot be used.
 */
export const prepareFieldEditor = (
  editor: RichTextEditor | undefined,
  rootEditor: PreparedRichTextEditor | undefined,
  place: string
): PreparedRichTextEditor => {
  if (editor !== undefined) {
    return prepareRichTextEditor(editor, rootEditor, place)
  }

  if (!rootEditor) {
    throw buildConfigError(
      `${place} is a richtext field without an editor. Install the package of an editor, add it to "plugins", and set what its function returns as "editor" in the CMS config or on the field. The docs list the editors: https://mostrajs.com/docs/cms/rich-text`
    )
  }

  return rootEditor
}
