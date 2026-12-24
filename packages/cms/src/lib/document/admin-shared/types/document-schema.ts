import type { z as zod } from "@medusajs/framework/zod"
import type { ClientBlock } from "../../../block/admin-shared"
import type { ValidationScope } from "../../../layout/admin-shared"
import type { ModelSchemas } from "../../../field/admin-shared"

/** `shape` checks every write. `publish` also requires the fields a publish needs. */
export type DocumentSchemaMode = "shape" | "publish"

export type Zod = typeof zod

export type ObjectSchema = zod.ZodObject<zod.ZodRawShape>

/**
 * What a block type's schema reads. The Admin's projection and the registry both have it, whichever form
 * their texts take, as the schema reads no text.
 */
export type SchemaBlock = Pick<
  ClientBlock<unknown>,
  "slug" | "fields" | "areas"
>

/** How the fields of a document or a block are checked. */
export type FieldCheckOptions = {
  mode: DocumentSchemaMode
  beforeFill: boolean
  partial: boolean
  /** The fields to check, by name. All are checked when it is left out, as a block's are. */
  checkedNames?: string[]
  /** Whether a model's rule is left out at a field outside `checkedNames`. */
  skipUnchecked?: boolean
  /** The document's validation scopes, whose `optional` ones may be left empty. */
  scopes?: ValidationScope[]
  /** The model's schemas, on the server. Left out in the Admin, where a field's word decides. */
  schemas?: ModelSchemas
}

/** What building the schemas of areas needs, the same at every level. */
export type AreaContext = {
  z: Zod
  /** The block types the areas may have. */
  blocks: SchemaBlock[]
  /** How the blocks' fields are checked, without their own schemas. */
  checkOptions: FieldCheckOptions
  /** Per block type, its schemas. Left out in the Admin. */
  blockSchemas: Record<string, ModelSchemas> | undefined
  /** The deepest level an area may be at. A document's own areas are level 1. */
  maxDepth: number
  /** Each block type's schema per level, so a type listed by several areas is built once. */
  builtBlockSchemas: Map<string, ObjectSchema>
}
