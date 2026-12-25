import { Text } from "@medusajs/ui"
import { EDITOR_MIN_HEIGHT } from "../constants/editor-height"

type EditorPlaceholderProps = {
  /** What shows in place of the editor. */
  message: string
}

/**
 * Stands in for the editor, in its shape: while its chunk loads, or once it failed.
 *
 * @param props - The message to show.
 */
export const EditorPlaceholder = ({ message }: EditorPlaceholderProps) => (
  <div
    className="bg-ui-bg-field shadow-borders-base flex items-start rounded-md px-3 py-2"
    style={{ minHeight: EDITOR_MIN_HEIGHT }}
  >
    <Text size="small" leading="compact" className="text-ui-fg-muted">
      {message}
    </Text>
  </div>
)
