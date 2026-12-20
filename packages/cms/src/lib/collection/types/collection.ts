import type { z } from "@medusajs/framework/zod"
import type { RegistryArea } from "../../area/types/area"
import type { ClientBlock } from "../../block/types/block"
import type { ClientText } from "../../config/types/text"
import type { Labels } from "../../config/types/content-type"
import type { EditMode } from "../../config/types/edit-mode"
import type { TableConfig } from "../../config/types/table"
import type {
  CollectionAction,
  ValidationScopeMode,
} from "../../config/types/collection"
import type { RegistryAreaLink } from "../../area/types/area-model"
import type { StoreColumns, StoreQuery } from "./store-query"
import type { PreparedFields } from "../../field/types/prepared-fields"
import type { RegistryLayoutSection } from "../../layout/types/layout-section"
import type { ValidationScope } from "../../layout/types/validation-scope"
import type { RelationType } from "../../model/types/model-description"

/**
 * What the Admin is told about a collection: what its table and form show and check, with every block
 * type its areas reach, at any depth, and how deep they may nest. The server answers its texts
 * as `ClientText`; a screen reads them as strings, which is the default.
 */
export type ClientCollection<TText = string> = Pick<
  RegistryCollection<TText>,
  | "slug"
  | "idPrefix"
  | "labels"
  | "drafts"
  | "singleton"
  | "store"
  | "admin"
  | "columns"
  | "unique"
  | "fields"
  | "areas"
  | "validationScopes"
> & {
  blocks: ClientBlock<TText>[]
  /** How many levels of areas a document can nest: its own areas are level 1. */
  maxDepth: number
}

/** Where the Admin's routes place a collection. */
type RegistryCollectionPlace<TText = ClientText> = {
  /** The slug of the collection's route, which its page and its documents' pages stand at. */
  route: string
  /** The buttons of the table's header, resolved from the node's children and the config's `actions`. */
  actions: CollectionAction<TText>[]
}

/** A relation of a collection's model to another registered collection, which a store read may follow. */
export type CollectionRelation = {
  type: RelationType
  /** The slug of the collection it points at. */
  target: string
}

/** A collection the plugin writes through its module's service, placed in the Admin's routes. */
export type RegistryCollection<TText = ClientText> =
  PreparedCollection<TText> & {
    admin: RegistryCollectionPlace<TText>
  }

/**
 * A collection as `prepareCollection` builds it, before the Admin's routes place it: what the
 * plugin writes through its module's service, whose methods are named after `key`.
 */
export type PreparedCollection<TText = ClientText> = PreparedFields<TText> & {
  key: string
  slug: string
  /** The prefix of the model's ids, unique across every registered model. */
  idPrefix: string
  labels: Labels<TText>
  /** Whether documents have drafts and versions; without, a save is live at once. */
  drafts: boolean
  /** Whether the collection holds at most one document, which cannot be deleted. */
  singleton: boolean
  store: boolean
  admin: {
    useAsTitle?: string
    /** The documents table, the default filled in; none for a singleton. */
    table?: TableConfig<TText>
    /**
     * Where a list's document is edited, or a singleton's sections that name no `edit`. The default is filled
     * in: `"page"` for a list, `"drawer"` for a singleton.
     */
    edit: EditMode
    description?: TText
    /** The form's sections, with their position and how each is edited filled in. */
    sections: RegistryLayoutSection<TText>[]
  }
  /** The model's scalar columns, system and CMS ones included: what a list shows and orders by. */
  columns: string[]
  /** The columns a unique index covers alone, which a write must keep free among live documents. */
  unique: string[]
  areas: RegistryArea<TText>[]
  /** What the config's `validationScope` says a save checks together, the default filled in. */
  validationScopeMode: ValidationScopeMode
  /** The validation scopes, with every field and area in exactly one of them. */
  validationScopes: ValidationScope[]
  /**
   * The fields whose column is not nullable and which have no default, so a create needs their value
   * whatever scope they are in.
   */
  requiredColumns: string[]
  /**
   * Each `manyToMany` field's key of ids with the relation a write and a read go through, e.g.
   * `{ tag_ids: "tags" }`, from `buildIdsKeyRelations`.
   */
  idsKeyRelations: Record<string, string>
  /**
   * Each relation of the model to a registered collection, by its name, from `buildCollectionRelations`:
   * `{ tags: { type: "manyToMany", target: "tag" } }`. A relation to a block, an area or a model no
   * collection registers is left out.
   */
  relations: Record<string, CollectionRelation>
  /** How the documents reach their areas; only for a collection with areas. */
  areaLink?: RegistryAreaLink
  /**
   * The document's columns the store answers, from `listStoreColumns`: by default, and when `fields` names
   * them. What `storeQuery` allows and what a store read selects start from them.
   */
  storeColumns: StoreColumns
  /** What the collection's store routes hand to Medusa's `validateAndTransformQuery`. */
  storeQuery: StoreQuery
  /** The schema of the Admin list's `filters`, from `buildAdminListFilters`. */
  adminListFilters: z.ZodType
}
