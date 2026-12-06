import type { MedusaContainer } from "@medusajs/framework/types"
import type { AbstractMediaProvider } from "../../media-provider/abstract-media-provider"
import type { MediaStore } from "../../media-provider/types/media"
/** A media provider class, as the config names it: `FileMediaProvider`, or a project's own. */
export type MediaProviderClass = {
  new (
    container: MedusaContainer,
    options: Record<string, unknown>
  ): AbstractMediaProvider
  identifier: string
  stores: MediaStore[]
  validateOptions(options: Record<string, unknown>): void
  prototype: AbstractMediaProvider
}

export type MediaConfig = {
  /** The provider media fields upload to and read from; there is no default. */
  provider: {
    resolve: MediaProviderClass
    /** Handed to the provider's `validateOptions` and constructor. */
    options?: Record<string, unknown>
  }
}
