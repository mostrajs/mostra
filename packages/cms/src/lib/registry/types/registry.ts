import type { RegistryCollection } from "../../collection"
import type { RegistryMediaProvider } from "../../media"
import type { RegistryBlock } from "../../block"
import type { RegistryAreaModel } from "../../area"
import type { RegistryRoute } from "../admin-shared/types/route"
export type Registry = {
  /** The module whose service holds every registered model. */
  module: string
  /** The model that ties documents to their blocks; none for a config without areas or blocks. */
  areaModel?: RegistryAreaModel
  collections: Record<string, RegistryCollection>
  /** The Admin's pages, in the tree's order: each route before its children. */
  routes: RegistryRoute[]
  blocks: Record<string, RegistryBlock>
  /** How many levels of areas a document can nest: its own areas are level 1. */
  maxDepth: number
  /** The base language of the documents as Medusa spells it, `null` when the config names none. */
  defaultLocale: string | null
  /** The media provider; none for a config without media fields. */
  media?: RegistryMediaProvider
  /** The i18next namespace whose keys the config's Admin texts are; none when they are plain text. */
  translationNs?: string
}
