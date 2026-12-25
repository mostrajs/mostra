import type { AnyField } from "../../field"
import type { DocumentError } from "../admin-shared/types/document-errors"
import type { LiveRelatedIds } from "../types/live-related-ids"
import { listHeldIds } from "./list-held-ids"
import { FieldType } from "../../config"

/**
 * Finds each id of a relationship field that names no live document of its target, at the field's path:
 * the one id of a `belongsTo`, or each id of a `manyToMany`'s list.
 *
 * @param fields - The collection's fields.
 * @param document - The values checked, a body's or a version's.
 * @param liveRelatedIds - Per relationship field, the ids of its values that name a live document.
 * @returns One error per missing id.
 */
export const findMissingRelations = (
  fields: AnyField[],
  document: Record<string, unknown>,
  liveRelatedIds: LiveRelatedIds
): DocumentError[] =>
  fields
    .filter(({ kind }) => kind === FieldType.RELATIONSHIP)
    .flatMap(({ name }) =>
      listHeldIds(document[name])
        .filter((id) => !liveRelatedIds[name]?.includes(id))
        .map((id) => ({
          path: name,
          message: `The document "${id}" was not found`,
        }))
    )
