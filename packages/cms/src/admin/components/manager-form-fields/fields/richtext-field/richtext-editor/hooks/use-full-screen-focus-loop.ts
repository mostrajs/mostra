import { type RefObject, useEffect } from "react"
import { findLoopedFocus } from "../utils/find-looped-focus"

/**
 * What Tab reaches in the editor: its enabled buttons, its editable area while it can be edited, and the
 * Markdown view's text area.
 */
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [contenteditable="true"], textarea:not([disabled])'

/**
 * While the editor is full screen, keeps Tab and Shift+Tab inside it, so the focus never reaches the
 * page hidden under the layer. A popover the editor opens renders in a portal outside it and keeps
 * its own Tab order.
 *
 * @param isFullScreen - Whether the editor is full screen; the listener exists only while it is.
 * @param wrapper - The editor's wrapper, the toolbar and the editable area inside it.
 */
export const useFullScreenFocusLoop = (
  isFullScreen: boolean,
  wrapper: RefObject<HTMLElement | null>
) => {
  useEffect(() => {
    const element = wrapper.current

    if (!isFullScreen || !element) {
      return
    }

    /**
     * Moves the focus to the other end of the editor when Tab would leave it.
     *
     * @param event - The key press, from inside the editor.
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") {
        return
      }

      const target = findLoopedFocus(
        Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)),
        document.activeElement as HTMLElement | null,
        event.shiftKey
      )

      if (target) {
        event.preventDefault()
        target.focus()
      }
    }

    element.addEventListener("keydown", handleKeyDown)

    return () => element.removeEventListener("keydown", handleKeyDown)
  }, [isFullScreen, wrapper])
}
