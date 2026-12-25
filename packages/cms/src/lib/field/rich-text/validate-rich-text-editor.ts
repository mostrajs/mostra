import { buildConfigError, type RichTextEditor } from "../../config"
import { isRecord } from "../../../shared/object/is-record"
import { hasFormatFunctions } from "./utils/has-format-functions"

/**
 * Checks that an `editor` of the config is what an editor's package returns: a `name`, a `format` with its
 * functions, and `prepareSettings`. TypeScript does not check a config written in JavaScript.
 *
 * @param editor - The `editor`, of the config or of a field.
 * @param place - Where the `editor` is, for error messages.
 * @throws When it is anything else, such as the package's function that was not called.
 */
export const validateRichTextEditor = (
  editor: RichTextEditor,
  place: string
): void => {
  const isEditor =
    isRecord(editor) &&
    typeof editor.name === "string" &&
    editor.name !== "" &&
    typeof editor.prepareSettings === "function" &&
    hasFormatFunctions(editor.format)

  if (!isEditor) {
    throw buildConfigError(
      `${place}: "editor" takes what the function of an editor's package returns, such as lexicalEditor()`
    )
  }
}
