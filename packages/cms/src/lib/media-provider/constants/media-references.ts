import { MediaReference } from "../../../shared/media/constants/media-reference"

/** Every kind of value a media field may store, in the order a read asks the provider for them. */
export const MEDIA_REFERENCES: readonly `${MediaReference}`[] =
  Object.values(MediaReference)
