import { type RefObject, useEffect } from "react"
import { isEscapeInside } from "../utils/is-escape-inside"

/**
 * While the editor is full screen, closes it on Escape with the focus inside it, and stops that Escape
 * there, so a Drawer or a modal holding the form stays open. A Radix dialog closes on Escape from a
 * listener on the document in the capture phase, so this one listens on `window` in the capture
 * phase, which runs first. Escape with the focus elsewhere, in an open popover among others, passes, as
 * does an Escape that ends the composition of an input method.
 *
 * @param isFullScreen - Whether the editor is full screen; the listener exists only while it is.
 * @param wrapper - The editor's wrapper, the toolbar and the editable area inside it.
 * @param close - Closes full screen.
 */
export const useFullScreenEscape = (
  isFullScreen: boolean,
  wrapper: RefObject<HTMLElement | null>,
  close: () => void
) => {
  useEffect(() => {
    if (!isFullScreen) {
      return
    }

    /**
     * Closes full screen on Escape inside the editor, before any other listener sees the key.
     *
     * @param event - The key press.
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !event.isComposing &&
        isEscapeInside(
          event.key,
          event.target instanceof Node ? event.target : null,
          wrapper.current
        )
      ) {
        event.stopPropagation()
        event.preventDefault()
        close()
      }
    }

    window.addEventListener("keydown", handleKeyDown, true)

    return () => window.removeEventListener("keydown", handleKeyDown, true)
  }, [isFullScreen, wrapper, close])
}
