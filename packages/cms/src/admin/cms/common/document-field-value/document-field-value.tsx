import type { ComponentType } from "react"
import type { FieldKind } from "../../../../lib/field/admin-shared"
import { ComboboxValue } from "./combobox-value"
import { MediaValue } from "./media-value"
import { RelationshipValue } from "./relationship-value"
import { SelectValue } from "./select-value"
import { TextValue } from "./text-value"
import type { DocumentFieldValueProps } from "./types/document-field-value-props"

/** The read-only view of each field kind, a component folder each, as the form keeps its inputs. */
const DOCUMENT_FIELD_VALUES: Record<
  FieldKind,
  ComponentType<DocumentFieldValueProps>
> = {
  text: TextValue,
  number: TextValue,
  boolean: TextValue,
  date: TextValue,
  text_list: TextValue,
  slug: TextValue,
  url: TextValue,
  richtext: TextValue,
  select: SelectValue,
  combobox: ComboboxValue,
  relationship: RelationshipValue,
  media: MediaValue,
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
  const Value = DOCUMENT_FIELD_VALUES[field.kind]

  return <Value field={field} value={value} pageValues={pageValues} />
}
