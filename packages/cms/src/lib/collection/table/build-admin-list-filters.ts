import { productValidators } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import type { RegistryField } from "../../field/types/field"
import { ADMIN_FILTER_KINDS } from "../constants/table-filters"

/** A text filter's value: one value, or a list of them, which matches any. */
const textFilter = z
  .union([z.string().min(1), z.array(z.string().min(1)).min(1)])
  .transform((value) => (Array.isArray(value) ? value : [value]))

/**
 * Tells whether the Admin list filters by a field: a `select`, a `boolean`, or a relationship on a
 * `belongsTo`'s foreign key. A `manyToMany`'s key of ids is no column, so a filter cannot name it.
 *
 * @param field - The field.
 * @returns Whether the list takes a filter of the field.
 */
const isAdminListFilter = ({ kind, multiple }: RegistryField): boolean =>
  ADMIN_FILTER_KINDS.includes(kind) && !(kind === "relationship" && multiple)

/**
 * Builds the schema of the Admin list's `filters`: a key per `select`, `boolean` and `belongsTo`
 * relationship field of the collection, a select's or a relationship's one value or several, a boolean read with
 * Medusa's `booleanString`. It takes every such field, not only those a table names, as a table of a
 * host's own, exported by `sub-admin-blocks-export`, sends them too. It is strict, so any other key
 * answers 400.
 *
 * @param fields - The collection's fields.
 * @returns The schema, optional, as a list may filter by nothing.
 */
export const buildAdminListFilters = (fields: RegistryField[]) =>
  z
    .strictObject(
      Object.fromEntries(
        fields
          .filter(isAdminListFilter)
          .map(({ name, kind }) => [
            name,
            (kind === "boolean"
              ? productValidators.booleanString()
              : textFilter
            ).optional(),
          ])
      )
    )
    .optional()
