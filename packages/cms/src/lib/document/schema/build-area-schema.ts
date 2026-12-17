import type {
  AreaContext,
  SchemaBlock,
  ObjectSchema,
} from "../types/document-schema"
import { addModelRules } from "./add-model-rules"
import { addFieldRules } from "./add-field-rules"
import { buildFieldShape } from "./build-field-shape"
import type { RegistryArea } from "../../area/types/area"
import type { z as zod } from "@medusajs/framework/zod"
import { TOO_DEEP_MESSAGE } from "../constants/document-schema"
import { formatAreaCountMessage } from "./utils/format-area-count-message"

/**
 * Builds the schema of a block of a type its area allows: its fields, its areas, an optional `id`,
 * and its type. Each area is optional, as a body that leaves one out keeps it as stored, and is
 * checked as an area is, a level deeper.
 *
 * @param context - What every level shares.
 * @param block - The block type.
 * @param level - The level of the area holding the block.
 * @returns The block's schema.
 */
const buildBlockSchema = (
  context: AreaContext,
  block: SchemaBlock,
  level: number
): ObjectSchema => {
  const key = `${block.slug}:${level}`
  const known = context.built.get(key)

  if (known) {
    return known
  }

  const { z, rules, blockSchemas } = context
  const { fields } = block
  const blockRules = {
    ...rules,
    partial: false,
    schemas:
      blockSchemas && (blockSchemas[block.slug] ?? { fields: {}, model: {} }),
  }
  const schema = addModelRules(
    z,
    addFieldRules(
      z,
      z.strictObject({
        id: z.string().optional(),
        mostra_block_type: z.literal(block.slug),
        ...buildFieldShape(z, fields),
        ...Object.fromEntries(
          block.areas.map((area) => [
            area.name,
            buildAreaSchema(context, area, level + 1).optional(),
          ])
        ),
      }),
      fields,
      blockRules
    ),
    fields,
    blockRules
  )

  context.built.set(key, schema)

  return schema
}

/**
 * Builds the schema of an area: a list of blocks, each checked by the schema of its
 * `mostra_block_type`. A type the area does not allow may only be sent as `{ id, mostra_block_type }`, which keeps a
 * stored block in its place; whether that id is stored in the area is the server's check. An area past
 * `maxDepth` takes no blocks. `publish` adds the area's `minRows` and `maxRows`.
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
  const { z, blocks, rules, maxDepth } = context

  if (level > maxDepth) {
    return z.array(z.unknown()).max(0, TOO_DEEP_MESSAGE)
  }

  const schemas = new Map(
    blocks
      .filter(({ slug }) => area.blocks.includes(slug))
      .map((block) => [block.slug, buildBlockSchema(context, block, level)])
  )
  const keptBlock = z.strictObject({
    id: z.string(),
    mostra_block_type: z.string(),
  })
  const item = z
    .looseObject({ mostra_block_type: z.string() })
    .superRefine((block, refinement) => {
      const result = (
        schemas.get(block.mostra_block_type) ?? keptBlock
      ).safeParse(block)

      for (const issue of result.error?.issues ?? []) {
        refinement.addIssue({ ...issue })
      }
    })

  if (rules.mode !== "publish") {
    return z.array(item)
  }

  const min = area.minRows
  const max = area.maxRows
  const withMin = min
    ? z.array(item).min(min, formatAreaCountMessage("minRows", min))
    : z.array(item)

  return max
    ? withMin.max(max, formatAreaCountMessage("maxRows", max))
    : withMin
}
