/** Whether the editor fills the whole Admin, and how a control switches it. */
export type FullScreenState = {
  isFullScreen: boolean
  /** Opens full screen when the editor is in its card, and closes it otherwise. */
  toggleFullScreen: () => void
}
