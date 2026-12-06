import { type RefObject, useLayoutEffect } from "react"

/**
 * Keeps a text area as tall as its text, from a least height up, as the editable area grows with its
 * content.
 *
 * @param textArea - The text area.
 * @param text - Its text, which changes its height.
 * @param minHeight - The least height, in pixels.
 */
export const useTextAreaHeight = (
  textArea: RefObject<HTMLTextAreaElement | null>,
  text: string,
  minHeight: number
) => {
  useLayoutEffect(() => {
    const element = textArea.current

    if (!element) {
      return
    }

    // Reset first, so the height can shrink when lines are removed.
    element.style.height = "auto"
    element.style.height = `${Math.max(element.scrollHeight, minHeight)}px`
  }, [textArea, text, minHeight])
}
