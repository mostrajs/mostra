import type { Media, MediaReference } from "../../media-provider"
import type { ReadPlacement } from "./read-placement"

/** The records a read found, by what the fields store. */
export type MediaRecords = Record<MediaReference, Media[]>

/** What a read of documents gives: where they have media, rich text and blocks, and the media records found. */
export type DocumentRead = {
  placement: ReadPlacement
  records: MediaRecords
  /**
   * Where the documents' related documents have media and rich text, by the relation's name, from
   * `buildRelationPlacements`; none when the read follows no relation.
   */
  relationPlacements?: Record<string, ReadPlacement>
}
