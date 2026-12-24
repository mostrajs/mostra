import { getForeignKey } from "@medusajs/framework/utils"
import type {
  ModelColumn,
  ModelDescription,
  ModelRelation,
} from "./admin-shared/types/model-description"
import type { DmlModel } from "../config"
import type { ParsedProperty, ParsedRelation } from "./types/parsed-property"
import { isParsedRelation } from "./utils/is-parsed-relation"
import { formatIdsKey } from "./format-ids-key"

/**
 * Describes a relation of a model, with its key: a `belongsTo`'s foreign key, as Medusa names it, or a
 * `manyToMany`'s key of ids.
 *
 * @param name - The relation's property.
 * @param parsed - The relation as its `parse` answers it.
 * @returns The relation.
 */
const describeRelation = (
  name: string,
  parsed: ParsedRelation
): ModelRelation => {
  const target = parsed.entity()
  const relation: ModelRelation = {
    name,
    type: parsed.type,
    target: target.parse().name,
    model: target,
    nullable: parsed.nullable,
  }

  if (parsed.type === "belongsTo") {
    relation.foreignKey = getForeignKey(parsed)
  }

  if (parsed.type === "manyToMany") {
    relation.idsKey = formatIdsKey(name)
  }

  return relation
}

/**
 * Describes a `manyToMany`'s key of ids as a column a field may name: a list, nullable as a write may
 * leave it empty.
 *
 * @param idsKey - The key.
 * @returns The column.
 */
const describeIdsKeyColumn = (idsKey: string): ModelColumn => ({
  name: idsKey,
  dataType: "array",
  nullable: true,
  hasDefault: false,
  searchable: false,
  translatable: false,
  unique: false,
})

/**
 * Describes a DML model in the terms the registry works with.
 *
 * @param entity - The DML model.
 * @returns Its names, id prefix, columns, relations, cascades and checks; the id and relations are
 * left out of the columns. A `belongsTo`'s foreign key, which Medusa names as it builds the entity, is a
 * column of `foreignKeyColumns` instead, and a `manyToMany`'s key of ids one of `idsKeyColumns`; a check
 * written as a function is left out of the checks.
 */
export const describeModel = (entity: DmlModel): ModelDescription => {
  const { name, tableName, schema, indexes, cascades, checks } = entity.parse()
  const uniqueByIndex = (indexes ?? [])
    .filter((index) => index.unique && index.on.length === 1)
    .map((index) => String(index.on[0]))
  const columns: ModelColumn[] = []
  const foreignKeyColumns: ModelColumn[] = []
  const idsKeyColumns: ModelColumn[] = []
  const relations: ModelRelation[] = []
  let idPrefix: string | undefined

  for (const [key, property] of Object.entries(schema)) {
    const parsed = (
      property as { parse: (name: string) => ParsedProperty | ParsedRelation }
    ).parse(key)

    if (isParsedRelation(parsed)) {
      const relation = describeRelation(key, parsed)

      relations.push(relation)

      if (relation.foreignKey) {
        foreignKeyColumns.push({
          name: relation.foreignKey,
          dataType: "text",
          nullable: relation.nullable,
          hasDefault: false,
          searchable: false,
          translatable: false,
          unique: uniqueByIndex.includes(relation.foreignKey),
        })
      }

      if (relation.idsKey) {
        idsKeyColumns.push(describeIdsKeyColumn(relation.idsKey))
      }
      continue
    }

    if (parsed.dataType.name === "id") {
      idPrefix = parsed.dataType.options?.prefix as string | undefined
      continue
    }

    columns.push({
      name: key,
      dataType: parsed.dataType.name,
      nullable: parsed.nullable,
      hasDefault: parsed.defaultValue !== undefined,
      searchable: parsed.dataType.options?.searchable === true,
      translatable: parsed.dataType.options?.translatable === true,
      unique:
        uniqueByIndex.includes(key) ||
        (parsed.indexes ?? []).some((index) => index.type === "unique"),
      choices: parsed.dataType.options?.choices as string[] | undefined,
    })
  }

  return {
    name,
    tableName,
    idPrefix,
    columns,
    foreignKeyColumns,
    idsKeyColumns,
    relations,
    cascades: cascades.delete ?? [],
    checks: (checks ?? []).flatMap((check) =>
      typeof check !== "function" && typeof check.expression === "string"
        ? [check.expression]
        : []
    ),
  }
}
