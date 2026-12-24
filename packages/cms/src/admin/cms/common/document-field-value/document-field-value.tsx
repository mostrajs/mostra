import type { ComponentType } from "react"
import { FieldType } from "../../../../lib/config/admin-shared"
import type { FieldKind } from "../../../../lib/field/admin-shared"
import { ComboboxValue } from "./combobox-value"
import { MediaValue } from "./media-value"
import { RelationshipValue } from "./relationship-value"
import { SelectValue } from "./select-value"
import { TextValue } from "./text-value"
import type { DocumentFieldValueProps } from "./types/document-field-value-props"

/** The read-only view of each field kind, a component folder each, as the form keeps its inputs. */
const FIELD_VALUE_VIEWS: Record<
  FieldKind,
  ComponentType<DocumentFieldValueProps>
> = {
  [FieldType.TEXT]: TextValue,
  [FieldType.NUMBER]: TextValue,
  [FieldType.BOOLEAN]: TextValue,
  [FieldType.DATE]: TextValue,
  [FieldType.TEXT_LIST]: TextValue,
  [FieldType.SLUG]: TextValue,
  [FieldType.URL]: TextValue,
  [FieldType.RICHTEXT]: TextValue,
  [FieldType.SELECT]: SelectValue,
  [FieldType.COMBOBOX]: ComboboxValue,
  [FieldType.RELATIONSHIP]: RelationshipValue,
  [FieldType.MEDIA]: MediaValue,
}

/**
 * Shows a document's field value read-only, through the view of its kind.
 *
 * @param props - The field, its value, and the page's values a view that reads labels asks with.
 */
export const DocumentFieldValue = ({
  field,
  value,
  pageValues,
}: DocumentFieldValueProps) => {
  const ValueView = FIELD_VALUE_VIEWS[field.kind]

  return <ValueView field={field} value={value} pageValues={pageValues} />
}
