import { Text } from "@medusajs/ui"

/** The placeholder's height in pixels, about the one of an empty editor, so the form moves little. */
const PLACEHOLDER_MIN_HEIGHT = 96

type EditorPlaceholderProps = {
  /** What shows in place of the editor. */
  message: string
}

/**
 * Stands in for the editor, in its shape: while its chunk loads, once it failed, or when the
 * Admin does not have it.
 *
 * @param props - The message to show.
 */
export const EditorPlaceholder = ({ message }: EditorPlaceholderProps) => (
  <div
    className="bg-ui-bg-field shadow-borders-base flex items-start rounded-md px-3 py-2"
    style={{ minHeight: PLACEHOLDER_MIN_HEIGHT }}
  >
    <Text size="small" leading="compact" className="text-ui-fg-muted">
      {message}
    </Text>
  </div>
)
