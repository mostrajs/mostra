import { FieldType } from "../../config"
import type { FieldKind } from "../../field"

/** The field types an editor filters a table by. */
export const TABLE_FILTER_FIELD_TYPES: `${FieldType}`[] = [
  FieldType.SELECT,
  FieldType.BOOLEAN,
]

/** The parameters a table keeps in the URL, beside its filters under their fields' names. */
export const TABLE_PARAMS = ["q", "order", "mostra_status", "offset"]

/** The field kinds the Admin list filters by. */
export const ADMIN_LIST_FILTER_KINDS: FieldKind[] = [
  FieldType.SELECT,
  FieldType.RELATIONSHIP,
  FieldType.BOOLEAN,
]
