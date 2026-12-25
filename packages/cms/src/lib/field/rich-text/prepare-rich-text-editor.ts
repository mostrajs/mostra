import {
  buildConfigError,
  type PreparedRichTextEditor,
  type RichTextEditor,
} from "../../config"
import { validateRichTextEditor } from "./validate-rich-text-editor"

/**
 * Prepares an `editor` of the config or of a field, with its options resolved.
 *
 * @param editor - The editor, as its package gives it.
 * @param rootEditor - The config's editor, for the editor of a field. Its settings reach an editor of the same
 * name alone, as another one could not read them.
 * @param place - Where the `editor` is, for error messages.
 * @returns The editor's name, format and settings.
 * @throws When the value is no editor, or its options cannot be used.
 */
export const prepareRichTextEditor = (
  editor: RichTextEditor,
  rootEditor: PreparedRichTextEditor | undefined,
  place: string
): PreparedRichTextEditor => {
  validateRichTextEditor(editor, place)

  const rootSettings =
    rootEditor?.name === editor.name ? rootEditor.settings : undefined

  try {
    const settings = editor.prepareSettings({ rootSettings })

    return { name: editor.name, format: editor.format, settings }
  } catch (error) {
    throw buildConfigError(
      `${place}: ${(error as Error)?.message ?? String(error)}`
    )
  }
}
