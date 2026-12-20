import type { ClientText, AreaConfig } from "../../../config/admin-shared"

/** An area of a collection: a named, ordered list of blocks of the types it allows. */
export type RegistryArea<TText = ClientText> = AreaConfig<TText> & {
  name: string
}
