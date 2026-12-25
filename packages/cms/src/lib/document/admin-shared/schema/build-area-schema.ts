import type {
  AreaContext,
  SchemaBlock,
  ObjectSchema,
} from "../types/document-schema"
import { addAreaCountRules } from "./add-area-count-rules"
import { buildFieldShape } from "./build-field-shape"
import { buildObjectSchema } from "./build-object-schema"
import { isAllowedInArea, type RegistryArea } from "../../../area/admin-shared"
import type { z as zod } from "@medusajs/framework/zod"
import { TOO_DEEP_MESSAGE } from "../constants/document-schema"
import { DocumentSchemaMode } from "../constants/document-schema-mode"

/**
 * Builds the schema of a block of a type its area allows: its fields, its areas, an optional `id`, and its
 * type. Each area is optional, as a body that leaves one out keeps it as stored, and is checked as an area
 * is, a level deeper.
 *
 * @param context - What every level shares.
 * @param block - The block type.
 * @param level - The level of the area the block is in.
 * @returns The block's schema.
 */
const buildBlockSchema = (
  context: AreaContext,
  block: SchemaBlock,
  level: number
): ObjectSchema => {
  const schemaKey = `${block.slug}:${level}`
  const builtSchema = context.builtBlockSchemas.get(schemaKey)

  if (builtSchema) {
    return builtSchema
  }

  const { z, checkOptions, blockSchemas } = context
  const { fields } = block
  const schemas =
    blockSchemas && (blockSchemas[block.slug] ?? { fields: {}, model: {} })
  const fieldShape = buildFieldShape(z, fields)
  const areaShape = Object.fromEntries(
    block.areas.map((area) => [
      area.name,
      buildAreaSchema(context, area, level + 1).optional(),
    ])
  )
  const shape = {
    id: z.string().optional(),
    mostra_block_type: z.literal(block.slug),
    ...fieldShape,
    ...areaShape,
  }
  const schema = buildObjectSchema(z, shape, fields, {
    ...checkOptions,
    partial: false,
    schemas,
  })

  context.builtBlockSchemas.set(schemaKey, schema)

  return schema
}

/**
 * Builds the schema of an area: a list of blocks, each checked by the schema of its `mostra_block_type`. A
 * type the area does not allow may only be sent as `{ id, mostra_block_type }`, which keeps a stored block in
 * its place. The server checks that the area stores that id. An area past `maxDepth` takes no blocks.
 * `publish` adds the area's `minRows` and `maxRows`.
 *
 * @param context - What every level shares.
 * @param area - The area.
 * @param level - Its level: a document's own areas are level 1.
 * @returns The area's schema.
 */
export const buildAreaSchema = (
  context: AreaContext,
  area: RegistryArea<unknown>,
  level: number
): zod.ZodType => {
  const { z, blocks, checkOptions, maxDepth } = context

  if (level > maxDepth) {
    // A refinement, not `.max(0)`: Zod 4 runs `.max()` on a text too, so a text would also be too deep.
    return z
      .array(z.unknown())
      .refine((blocks) => !blocks.length, { message: TOO_DEEP_MESSAGE })
  }

  const schemasBySlug = new Map(
    blocks
      .filter(({ slug }) => isAllowedInArea(area, slug))
      .map((block) => [block.slug, buildBlockSchema(context, block, level)])
  )
  const keptBlock = z.strictObject({
    id: z.string(),
    mostra_block_type: z.string(),
  })
  const blockSchema = z
    .looseObject({ mostra_block_type: z.string() })
    .superRefine((block, refinement) => {
      const schema = schemasBySlug.get(block.mostra_block_type) ?? keptBlock
      const { error } = schema.safeParse(block)

      for (const issue of error?.issues ?? []) {
        refinement.addIssue({ ...issue })
      }
    })

  const areaSchema = z.array(blockSchema)

  return checkOptions.mode === DocumentSchemaMode.PUBLISH
    ? addAreaCountRules(areaSchema, area)
    : areaSchema
}
