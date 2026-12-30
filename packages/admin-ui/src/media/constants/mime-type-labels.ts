/** The short labels of the MIME types whose subtype does not read as the name of a format. */
export const MIME_TYPE_LABELS: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
  "image/gif": "GIF",
  "image/svg+xml": "SVG",
  "image/avif": "AVIF",
  "image/x-icon": "ICO",
  "image/vnd.microsoft.icon": "ICO",
  "audio/mpeg": "MP3",
  "video/quicktime": "MOV",
  "text/plain": "TXT",
  "text/markdown": "MD",
  "application/pdf": "PDF",
  "application/msword": "DOC",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "DOCX",
  "application/vnd.ms-excel": "XLS",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "application/vnd.ms-powerpoint": "PPT",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "PPTX",
  "application/vnd.oasis.opendocument.text": "ODT",
  "application/vnd.oasis.opendocument.spreadsheet": "ODS",
  "application/vnd.oasis.opendocument.presentation": "ODP",
  "application/x-zip-compressed": "ZIP",
}

/** The translation keys of the MIME types that take every format of a kind. */
export const WILDCARD_LABEL_KEYS: Record<string, string> = {
  "image/*": "media.types.image",
  "video/*": "media.types.video",
  "audio/*": "media.types.audio",
  "text/*": "media.types.text",
}
