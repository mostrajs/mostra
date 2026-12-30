import { useContext } from "react"
import { getOrCreateContext } from "../../../store/get-or-create-context"
import type { MediaRecordStore } from "../../hooks/use-media-record-store"
import type { MediaSource } from "../../types/media-source"

/** What the media fields of one form share. */
export type MediaFieldsContextValue = {
  /** Where the files come from. It is `undefined` until the form knows it. */
  source?: MediaSource
  /** The form's records and chosen files. */
  records: MediaRecordStore
  /** Whether the library opens stacked on the route modal around the form. */
  stacksOnRouteModal: boolean
}

/** What the form's `MediaFieldsProvider` gives, `null` outside one. */
export const MediaFieldsContext =
  getOrCreateContext<MediaFieldsContextValue | null>("mediaFields", null)

/**
 * Gives what the media fields of the form around the component share.
 *
 * @returns The source, the record store and whether the library stacks.
 * @throws When no `MediaFieldsProvider` is around the component.
 */
export const useMediaFields = (): MediaFieldsContextValue => {
  const context = useContext(MediaFieldsContext)

  if (!context) {
    throw new Error("A media field must sit inside a MediaFieldsProvider")
  }

  return context
}
