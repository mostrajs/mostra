import type { Media, MediaStore } from "../../media-provider/types/media"
import type { ReadPlacement } from "./read-placement"

/** The records a read found, by what the fields store. */
export type MediaRecords = Record<MediaStore, Media[]>

/** What a read of media gives: where the documents have media, and the records found. */
export type MediaRead = {
  placement: ReadPlacement
  records: MediaRecords
}
