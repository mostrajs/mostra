import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { ArrowsPointingOut, ArrowsReduceDiagonal } from "@medusajs/icons"
import { useEffect, useRef } from "react"
import { useManagerFormFieldsTranslation } from "../../../../../../hooks/use-manager-form-fields-translation"
import { useFullScreen } from "../../../hooks/use-full-screen"
import { ToolbarButton } from "../../../toolbar-button"
import type { EditorItemProps } from "../../../types/editor-item"

type FullScreenButtonProps = EditorItemProps

/**
 * Opens the editor over the whole Admin and closes it again. It shows in a disabled field too, which
 * can be read at full size. Its name says what a press does, so it carries no pressed state, which
 * would contradict the name. Opening it gives the focus to the editor; closing it, by the button or by
 * Escape, gives the focus back to the button.
 *
 * @param props - What every editor item gets; it reads only `disabled`, which the toolbar never sets
 * for it, as it works read-only and in every view.
 */
export const FullScreenButton = ({ disabled }: FullScreenButtonProps) => {
  const [editor] = useLexicalComposerContext()
  const { t } = useManagerFormFieldsTranslation()
  const { isFullScreen, toggleFullScreen } = useFullScreen()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const wasFullScreenRef = useRef(isFullScreen)

  useEffect(() => {
    if (wasFullScreenRef.current && !isFullScreen) {
      buttonRef.current?.focus()
    }
    wasFullScreenRef.current = isFullScreen
  }, [isFullScreen])

  /**
   * Switches full screen, and on opening it puts the focus back in the editor, at its last selection.
   */
  const handleClick = () => {
    toggleFullScreen()
    if (!isFullScreen) {
      editor.focus()
    }
  }

  return (
    <ToolbarButton
      ref={buttonRef}
      label={
        isFullScreen
          ? t("richText.closeFullScreen")
          : t("richText.openFullScreen")
      }
      disabled={disabled}
      onClick={handleClick}
    >
      {isFullScreen ? <ArrowsReduceDiagonal /> : <ArrowsPointingOut />}
    </ToolbarButton>
  )
}
