import type { MediaSource } from "../../types/media-source"
import { useMediaFields } from "./use-media-fields"

/**
 * Gives the media source of the form around the component, for a part of a field that only renders once the
 * source is known, such as the library.
 *
 * @returns The source.
 * @throws When the form has no source.
 */
export const useMediaSource = (): MediaSource => {
  const { source } = useMediaFields()

  if (!source) {
    throw new Error("The media library needs the form's media source")
  }

  return source
}
