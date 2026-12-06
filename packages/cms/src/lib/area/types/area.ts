import type { ClientText } from "../../config/types/text"
import type { AreaConfig } from "../../config/types/area"

/** An area of a collection: a named, ordered list of blocks of the types it allows. */
export type RegistryArea<TText = ClientText> = AreaConfig<TText> & {
  name: string
}
