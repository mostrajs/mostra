import type { z as zod } from "@medusajs/framework/zod"
import type { RegistryArea } from "../../../area/admin-shared"
import type { ClientCollection } from "../../../collection/admin-shared"
import type { Zod, SchemaBlock, AreaContext } from "../types/document-schema"
import type { DocumentSchemaMode } from "../constants/document-schema-mode"
import type { ModelSchemas } from "../../../field/admin-shared"
import type { ValidationScope } from "../../../layout/admin-shared"
import { isChecked } from "./utils/is-checked"
import { buildFieldShape } from "./build-field-shape"
import { buildAreaSchema } from "./build-area-schema"
import { buildObjectSchema } from "./build-object-schema"

/** How `buildDocumentSchema` checks a document. */
export type DocumentSchemaOptions = {
  /** `shape` for every write, `publish` for a published document. */
  mode: DocumentSchemaMode
  /**
   * The body is checked before the server fills each empty field that has a `from` column and each field left
   * out that has a default. So such a field is not required yet. The server checks it again once filled.
   */
  beforeFill?: boolean
  /**
   * The body of an edit, which leaves out the fields it does not change, so a required field is checked only
   * when the body has its key. The server checks the whole document again.
   */
  partial?: boolean
  /**
   * The names of the document's fields and areas to check, every one when left out. A field or an area
   * outside them has no check of its own, not even of its type.
   */
  checkedNames?: string[]
  /**
   * The collection's validation scopes, for a save: the fields of an `optional` one are not required
   * while all of them are empty. Left out, as at a publish, every required field is.
   */
  scopes?: ValidationScope[]
  /**
   * The collection's schemas: each field's and its own `serverValidation` and `serverPublishValidation`. Only
   * the server has them. The Admin leaves them out, checks a field's word, and asks the server to validate
   * the rest.
   */
  schemas?: ModelSchemas
  /** Per block type, by its slug, its schemas, as `schemas` has the collection's. */
  blockSchemas?: Record<string, ModelSchemas>
}

/**
 * What the document schema reads: its fields and, when given, its areas with the block types they reach and
 * how deep they may nest. Without `maxDepth` only the document's own areas are read.
 */
type SchemaCollection = Pick<ClientCollection<unknown>, "fields"> & {
  /** Whether a rule's issue at a field outside `checkedNames` waits for the save that checks the field. */
  singleton?: boolean
  areas?: RegistryArea<unknown>[]
  blocks?: SchemaBlock[]
  maxDepth?: number
}

/**
 * Builds the validation schema of a document: its own columns and, when the collection is given with
 * them, its areas.
 *
 * Unknown keys, a column the config lists as no field included, are refused. Every field's type is optional
 * and nullable, and what its value breaks beyond its type is checked apart. So a missing value is reported
 * next to the type errors of the other fields. The server runs the fields' schemas, an empty value as `null`
 * with `Required` unless a schema says otherwise. The Admin, which has none, checks a field's word. An area
 * key absent from the body is not checked. A block is checked whole, its areas at any depth down to
 * `maxDepth` included. `partial` and `checkedNames` reach only the document's own keys. Only the fields and areas
 * in `checkedNames` are checked, and the collection's rules still read the others. With `scopes`, an optional
 * validation scope passes empty or complete.
 *
 * @param z - The Zod instance of the caller: the backend's or the Admin's.
 * @param collection - The fields, the areas with the block types they reach, `maxDepth` and whether it
 * is a singleton, that the schema reads.
 * @param options - How the document is checked, as `DocumentSchemaOptions` describes.
 * @returns The schema.
 */
export const buildDocumentSchema = (
  z: Zod,
  collection: SchemaCollection,
  {
    mode,
    beforeFill = false,
    partial = false,
    checkedNames,
    scopes,
    schemas,
    blockSchemas,
  }: DocumentSchemaOptions
): zod.ZodType => {
  const { fields, singleton } = collection
  const checkOptions = {
    mode,
    beforeFill,
    partial,
    checkedNames,
    skipUnchecked: singleton,
    scopes,
    schemas,
  }
  const context: AreaContext = {
    z,
    blocks: collection.blocks ?? [],
    checkOptions: { mode, beforeFill, partial },
    blockSchemas,
    maxDepth: collection.maxDepth ?? 1,
    builtBlockSchemas: new Map(),
  }
  const fieldShape = buildFieldShape(z, fields, checkedNames)
  const areaShape = Object.fromEntries(
    (collection.areas ?? []).map((area) => [
      area.name,
      isChecked(checkedNames, area.name)
        ? buildAreaSchema(context, area, 1).optional()
        : z.unknown().optional(),
    ])
  )

  return buildObjectSchema(
    z,
    { ...fieldShape, ...areaShape },
    fields,
    checkOptions
  )
}
