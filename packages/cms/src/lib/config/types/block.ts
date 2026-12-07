import type { ContentTypeConfig } from "./content-type"
import type { LayoutBlockSectionConfig } from "./layout"
import type { AreaConfig } from "./area"
export type BlockConfig = ContentTypeConfig & {
  admin?: {
    /** Sections of the block's card; a field in none of them shows before them. */
    sections?: LayoutBlockSectionConfig[]
  }
  /**
   * Areas inside the block, by name, whose items are blocks of the types each lists. Each is stored as
   * an area row whose `mostra_parent_id` is the block's id; the block's model needs no relation for it.
   */
  areas?: Record<string, AreaConfig>
}
