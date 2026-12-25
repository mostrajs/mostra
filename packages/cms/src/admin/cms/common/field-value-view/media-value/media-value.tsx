import { MediaThumbnail } from "../../../../components/media/media-thumbnail"
import { EMPTY_FIELD_VALUE } from "../../field/utils/format-field-value"
import type { FieldValueViewProps } from "../types/field-value-view-props"
import type { MediaRecord } from "../../../../components/media/types/media-record"

type MediaValueProps = FieldValueViewProps

/**
 * The read-only view of a `media` field: a thumbnail per record the read holds. A value that is not a
 * record - nothing stored yet - shows as empty.
 *
 * @param props - The field and its value.
 */
export const MediaValue = ({ value }: MediaValueProps) => {
  const records = (Array.isArray(value) ? value : [value]).filter(
    (record): record is MediaRecord =>
      typeof record === "object" && record !== null
  )

  if (!records.length) {
    return <>{EMPTY_FIELD_VALUE}</>
  }

  return (
    <div className="flex flex-wrap gap-2">
      {records.map((record) => (
        <MediaThumbnail key={record.id} media={record} />
      ))}
    </div>
  )
}
