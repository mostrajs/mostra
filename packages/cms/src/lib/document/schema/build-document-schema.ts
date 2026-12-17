import type { z as zod } from "@medusajs/framework/zod"
import type { RegistryArea } from "../../area/types/area"
import type { ClientBlock } from "../../block/types/block"
import type { ClientCollection } from "../../collection/types/collection"
import { formatAreaCountMessage } from "./utils/format-area-count-message"
import { isInEmptyScope } from "../validation-scope/is-in-empty-scope"
import { buildValueSchema } from "../../field/schema/build-value-schema"
import { findDefaultValue } from "../../field/default-value/utils/find-default-value"
import { isFilled } from "../../field/utils/is-filled"
import { isReadableByRule } from "../../field/server-validation/utils/is-readable-by-rule"
import { isRefusedByColumn } from "../../field/required/utils/is-refused-by-column"
import type { ModelValidation } from "../../config/types/content-type"
import type { AnyField } from "../../field/types/field"
import { REQUIRED_MESSAGE } from "../constants/document-schema"
import type { DocumentSchemaMode } from "../types/document-schema"
import type {
  FieldSchemas,
  ModelSchemas,
} from "../../field/types/field-schemas"
import type { ValidationScope } from "../../layout/types/validation-scope"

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
   * The body of an edit, which leaves out the fields it does not change, so a required field is checked
   * only when the body holds its key; the server checks the whole document again.
   */
  partial?: boolean
  /**
   * The names of the document's fields and areas to check, every one when left out. A field or an area
   * outside them has no check of its own, not even of its type.
   */
  checked?: string[]
  /**
   * The collection's validation scopes, for a save: the fields of an `optional` one are not required
   * while all of them are empty. Left out, as at a publish, every required field is.
   */
  scopes?: ValidationScope[]
  /**
   * The collection's schemas: each field's and its own `serverValidation` and `serverPublishValidation`. Only the
   * server has them; the Admin leaves them out, checks a field's word, and asks the server to validate
   * the rest.
   */
  schemas?: ModelSchemas
  /** Per block type, by its slug, its schemas, as `schemas` holds the collection's. */
  blockSchemas?: Record<string, ModelSchemas>
}

type Zod = typeof zod

type ObjectSchema = zod.ZodObject<zod.ZodRawShape>

/**
 * What a block type's schema reads: the Admin's projection and the registry both hold it, whichever form
 * its texts take, as the schema reads none.
 */
type SchemaBlock = Pick<ClientBlock<unknown>, "slug" | "fields" | "areas">

/**
 * What the document schema reads: its fields and, when given, its areas with the block types they
 * reach, and how deep they may nest - 1, the document's own areas only, when left out.
 */
type SchemaCollection = Pick<ClientCollection<unknown>, "fields"> & {
  /** Whether a rule's issue at a field outside `checked` waits for the save that checks the field. */
  singleton?: boolean
  areas?: RegistryArea<unknown>[]
  blocks?: SchemaBlock[]
  maxDepth?: number
}

/** How the fields of a document or a block are checked. */
type FieldRules = {
  mode: DocumentSchemaOptions["mode"]
  beforeFill: boolean
  partial: boolean
  /** The fields to check, by name. All are checked when it is left out, as a block's are. */
  checked?: string[]
  /** Whether a model's rule is left out at a field outside `checked`. */
  skipUnchecked?: boolean
  /** The document's validation scopes, whose `optional` ones may be left empty. */
  scopes?: ValidationScope[]
  /** The model's schemas, on the server; left out in the Admin, where a field's word decides. */
  schemas?: ModelSchemas
}

/** What building the schemas of areas needs, the same at every level. */
type AreaContext = {
  z: Zod
  /** The block types the areas may hold. */
  blocks: SchemaBlock[]
  /** How the blocks' fields are checked, without their own schemas. */
  rules: FieldRules
  /** Per block type, its schemas; left out in the Admin. */
  blockSchemas: Record<string, ModelSchemas> | undefined
  /** The deepest level an area may sit at: a document's own areas are level 1. */
  maxDepth: number
  /** Each block type's schema per level, so a type listed by several areas is built once. */
  built: Map<string, ObjectSchema>
}

/**
 * Tells whether a name is one of those to check.
 *
 * @param checked - The names to check, or `undefined` for every name.
 * @param name - The name of a field or an area.
 * @returns Whether it is checked.
 */
const isChecked = (checked: string[] | undefined, name: string): boolean =>
  !checked || checked.includes(name)

/**
 * Builds the shape of an object's fields, each optional and nullable. A field that is not checked takes
 * any value.
 *
 * @param z - The Zod instance of the caller.
 * @param fields - The editable fields.
 * @param checked - The fields to check, or `undefined` for every field.
 * @returns The shape, by field name.
 */
const buildFieldShape = (
  z: Zod,
  fields: AnyField[],
  checked?: string[]
): zod.ZodRawShape =>
  Object.fromEntries(
    fields.map((field) => [
      field.name,
      isChecked(checked, field.name)
        ? buildValueSchema(z, field).nullable().optional()
        : z.unknown().optional(),
    ])
  )

/**
 * Finds the first message of the schemas a value fails, in their order.
 *
 * @param schemas - The schemas to run, a missing one skipped.
 * @param value - The value they get.
 * @param params - The parse's own params, such as its message for an issue without one.
 * @returns The message, or `undefined` when the value passes them all.
 */
const findSchemaMessage = (
  schemas: (zod.ZodType | undefined)[],
  value: unknown,
  params?: zod.core.ParseContext<zod.core.$ZodIssue>
): string | undefined => {
  for (const schema of schemas) {
    const result = schema?.safeParse(value, params)

    if (result && !result.success) {
      return result.error.issues[0]?.message
    }
  }

  return undefined
}

/**
 * Lists the schemas a mode checks: the one of every save, and at a publish the one of a publish after
 * it.
 *
 * @param mode - How the document is checked.
 * @param schemas - The save and publish schemas of a field or of a model.
 * @returns The schemas, in the order they run, each `undefined` when the config gives none.
 */
const listModeSchemas = <TSchema>(
  mode: FieldRules["mode"],
  schemas: FieldSchemas<TSchema> | undefined
): (TSchema | undefined)[] =>
  mode === "publish" ? [schemas?.save, schemas?.publish] : [schemas?.save]

/**
 * Brings a submitted value to the form a schema gets: a date as its ISO text, anything else as it is.
 *
 * @param value - The value.
 * @returns The value a schema gets.
 */
const normalizeRuleValue = (value: unknown): unknown =>
  value instanceof Date ? value.toISOString() : value

/**
 * Tells whether a refinement runs: next to the field errors, and not when the value is no object at
 * all.
 *
 * @param payload - The parse's payload.
 * @returns Whether the value is an object.
 */
const isObjectPayload = (payload: { value: unknown }): boolean =>
  typeof payload.value === "object" && payload.value !== null

/**
 * Finds what a field's value breaks beyond its type, the one check of a field the shape cannot make. An empty
 * value - missing, `null`, `""` or `[]` - reaches the field's schemas as `null`. An issue the schema gives no
 * message has `Required`. Without schemas, as in the Admin, the field's word decides, `publish` at a publish
 * only. An empty value that is sent is refused too when the column is not nullable, whatever the schemas say.
 * A slug the server fills from its source, and a field left out that has a default, are not required before
 * they are filled. A filled value of the field's type reaches its schemas with their own messages, a date as
 * its ISO text. A value of another type is left to the shape's error. A publish runs the schema of a publish
 * after the one of every save.
 *
 * @param z - The Zod instance of the caller.
 * @param field - The field.
 * @param value - Its submitted value.
 * @param rules - How the fields are checked.
 * @returns The message, or `undefined` when the value fits.
 */
const findFieldMessage = (
  z: Zod,
  field: AnyField,
  value: unknown,
  { mode, beforeFill, schemas }: FieldRules
): string | undefined => {
  const checked = listModeSchemas(mode, schemas?.fields[field.name])

  if (!isFilled(field, value)) {
    const isLeftToFill =
      field.from !== undefined ||
      (value === undefined && findDefaultValue(field) !== undefined)

    if (beforeFill && isLeftToFill) {
      return undefined
    }

    const isRefused = isRefusedByColumn(field, value)

    if (!schemas) {
      const required =
        isRefused ||
        field.required === "always" ||
        (mode === "publish" && field.required === "publish")

      return required ? REQUIRED_MESSAGE : undefined
    }

    return (
      findSchemaMessage(checked, null, { error: () => REQUIRED_MESSAGE }) ??
      (isRefused ? REQUIRED_MESSAGE : undefined)
    )
  }

  if (!buildValueSchema(z, field).safeParse(value).success) {
    return undefined
  }

  return findSchemaMessage(checked, normalizeRuleValue(value))
}

/**
 * Adds to an object's schema the check of each field that a type cannot say, as `findFieldMessage`
 * makes it, so a missing value is reported next to the type errors of the other fields. A field a
 * partial body leaves out is not checked, nor is one outside `checked`. One in an optional validation
 * scope left empty is refused only where its column cannot store it.
 *
 * @param z - The Zod instance of the caller.
 * @param schema - The object's schema, its fields' shape included.
 * @param fields - The editable fields.
 * @param rules - How the fields are checked.
 * @returns The schema with the checks.
 */
const addFieldRules = (
  z: Zod,
  schema: ObjectSchema,
  fields: AnyField[],
  rules: FieldRules
): ObjectSchema => {
  return fields
    .filter(({ name }) => isChecked(rules.checked, name))
    .reduce(
      (current, field) =>
        current.refine(
          (document: Record<string, unknown>) =>
            (rules.partial && !(field.name in document)) ||
            findFieldMessage(z, field, document[field.name], rules) ===
              undefined ||
            (isInEmptyScope(rules.scopes ?? [], fields, field.name, document) &&
              !isRefusedByColumn(field, document[field.name])),
          {
            path: [field.name],
            error: (issue) =>
              findFieldMessage(
                z,
                field,
                (issue.input as Record<string, unknown>)[field.name],
                rules
              ),
            when: isObjectPayload,
          }
        ),
      schema
    )
}

/**
 * Builds the values a model's rule gets: every field of the model by name. An empty value is `null` and a
 * date is its ISO text, as a field's schema gets them. A field whose issues are left out gives `null` too
 * when the rule cannot read its value, such as an option the config has dropped. Otherwise the rule would not
 * run and nothing would say so.
 *
 * @param z - The Zod instance of the caller.
 * @param rule - The rule.
 * @param fields - The model's fields.
 * @param values - The model's submitted values.
 * @param isSkipped - Tells whether the issues at a field are left out.
 * @returns The values, by field name.
 */
const buildRuleValues = (
  z: Zod,
  rule: ModelValidation,
  fields: AnyField[],
  values: Record<string, unknown>,
  isSkipped: (name: string) => boolean
): Record<string, unknown> =>
  Object.fromEntries(
    fields.map((field) => {
      const { name } = field
      const value = values[name]

      if (!isFilled(field, value)) {
        return [name, null]
      }

      const ruleValue = normalizeRuleValue(value)
      const isUnreadable =
        isSkipped(name) && !isReadableByRule(z, rule, name, ruleValue)

      return [name, isUnreadable ? null : ruleValue]
    })
  )

/**
 * Adds to an object's schema its model's own rules over its fields together. The rule of every save comes
 * first. The rule of a publish follows at a publish, only when no issue of the first stays. A rule runs once
 * no checked field of the model has an issue, so a field is reported once. It runs beside the issues of
 * anything else, a block's included. It gets every field, those outside `checked` too. An issue whose path
 * starts with a field lands at that field, and any other at the object. With `skipUnchecked`, an issue at a
 * field outside `checked` is left out. The rules need the values once the server filled them, so a
 * `beforeFill` check leaves them to the server's later check. A `partial` check leaves out the document's
 * rules alone, as a block is checked whole.
 *
 * @param z - The Zod instance of the caller.
 * @param schema - The object's schema, its field rules included.
 * @param fields - The model's fields.
 * @param rules - How the fields are checked, with the model's schemas on the server.
 * @returns The schema with the rules, or as it was without any.
 */
const addModelRules = (
  z: Zod,
  schema: ObjectSchema,
  fields: AnyField[],
  { mode, beforeFill, partial, checked, skipUnchecked, schemas }: FieldRules
): ObjectSchema => {
  const modelRules = listModeSchemas(mode, schemas?.model).filter(
    (rule) => rule !== undefined
  )
  /**
   * Tells whether an issue's first path key names one of the fields, so the issue goes to that field.
   *
   * @param key - The key.
   * @returns Whether it is a field's name.
   */
  const isField = (key: PropertyKey | undefined) =>
    fields.some(({ name }) => name === key)
  /**
   * Tells whether an issue waits for another save, the one that checks the field it is at.
   *
   * @param key - The issue's first path key.
   * @returns Whether the issue is left out.
   */
  const isSkipped = (key: PropertyKey | undefined) =>
    Boolean(skipUnchecked) && isField(key) && !isChecked(checked, String(key))

  if (!modelRules.length || beforeFill || partial) {
    return schema
  }

  return schema.superRefine(
    (values: Record<string, unknown>, context) => {
      for (const rule of modelRules) {
        const ruleValues = buildRuleValues(z, rule, fields, values, isSkipped)
        const issues = (rule.safeParse(ruleValues).error?.issues ?? []).filter(
          (issue) => !isSkipped(issue.path[0])
        )

        for (const issue of issues) {
          context.addIssue({
            code: "custom",
            path: isField(issue.path[0]) ? [issue.path[0]] : [],
            message: issue.message,
          })
        }

        if (issues.length) {
          return
        }
      }
    },
    {
      when: (payload) =>
        isObjectPayload(payload) &&
        !payload.issues.some((issue) => isField(issue.path?.[0])),
    }
  )
}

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
const buildAreaSchema = (
  context: AreaContext,
  area: RegistryArea<unknown>,
  level: number
): zod.ZodType => {
  const { z, blocks, rules, maxDepth } = context

  if (level > maxDepth) {
    return z.array(z.unknown()).max(0, "Blocks cannot be nested this deep")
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

/**
 * Builds the validation schema of a document: its own columns and, when the collection is given with
 * them, its areas.
 *
 * Unknown keys, a column the config lists as no field included, are refused. Every field's type is optional
 * and nullable, and what its value breaks beyond its type is checked apart. So a missing value is reported
 * next to the type errors of the other fields. The server runs the fields' schemas, an empty value as `null`
 * with `Required` unless a schema says otherwise. The Admin, which has none, checks a field's word. An area
 * key absent from the body is not checked. A block is checked whole, its areas at any depth down to
 * `maxDepth` included. `partial` and `checked` reach only the document's own keys. Only the fields and areas
 * in `checked` are checked, and the collection's rules still read the others. With `scopes`, an optional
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
    checked,
    scopes,
    schemas,
    blockSchemas,
  }: DocumentSchemaOptions
): zod.ZodType => {
  const { fields, singleton } = collection
  const rules = {
    mode,
    beforeFill,
    partial,
    checked,
    skipUnchecked: singleton,
    scopes,
    schemas,
  }
  const context: AreaContext = {
    z,
    blocks: collection.blocks ?? [],
    rules: { mode, beforeFill, partial },
    blockSchemas,
    maxDepth: collection.maxDepth ?? 1,
    built: new Map(),
  }
  const areas = Object.fromEntries(
    (collection.areas ?? []).map((area) => [
      area.name,
      isChecked(checked, area.name)
        ? buildAreaSchema(context, area, 1).optional()
        : z.unknown().optional(),
    ])
  )

  return addModelRules(
    z,
    addFieldRules(
      z,
      z.strictObject({ ...buildFieldShape(z, fields, checked), ...areas }),
      fields,
      rules
    ),
    fields,
    rules
  )
}
