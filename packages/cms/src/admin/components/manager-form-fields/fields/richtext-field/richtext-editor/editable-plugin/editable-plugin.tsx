import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { useEffect } from "react"

type EditablePluginProps = {
  disabled?: boolean
}

/**
 * Keeps the editor's text editable while the field is enabled and read-only while it is disabled. The
 * editor is built once per mounted field, with the `disabled` it had then, so a later change reaches
 * the text only through this plugin. It renders nothing.
 *
 * @param props - Whether the field is disabled.
 */
export const EditablePlugin = ({ disabled }: EditablePluginProps) => {
  const [editor] = useLexicalComposerContext()

  useEffect(() => {
    editor.setEditable(!disabled)
  }, [editor, disabled])

  return null
}
