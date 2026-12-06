import { type RefObject, useCallback, useMemo, useState } from "react"
import type { FullScreenState } from "../types/full-screen"
import { useFullScreenEscape } from "./use-full-screen-escape"
import { useFullScreenFocusLoop } from "./use-full-screen-focus-loop"

/**
 * Holds whether one editor is full screen, and while it is, closes it on Escape and keeps Tab inside
 * it. The editor provides the result through `FullScreenContext`.
 *
 * @param wrapper - The editor's wrapper, which full screen lays over the whole Admin.
 * @returns Whether the editor is full screen, and its toggle; the toggle keeps its identity.
 */
export const useFullScreenState = (
  wrapper: RefObject<HTMLElement | null>
): FullScreenState => {
  const [isFullScreen, setFullScreen] = useState(false)
  const toggleFullScreen = useCallback(
    () => setFullScreen((current) => !current),
    []
  )
  const closeFullScreen = useCallback(() => setFullScreen(false), [])

  useFullScreenEscape(isFullScreen, wrapper, closeFullScreen)
  useFullScreenFocusLoop(isFullScreen, wrapper)

  return useMemo(
    () => ({ isFullScreen, toggleFullScreen }),
    [isFullScreen, toggleFullScreen]
  )
}
