/**
 * Tells the name a record is shown under: its file name, or without one the last segment of its URL.
 * A segment that is not valid URL encoding, such as `100%.png`, is shown as it is.
 *
 * @param media - The record's file name and URL.
 * @returns The name.
 */
export const formatMediaName = (media: {
  filename?: string
  url: string
}): string => {
  if (media.filename) {
    return media.filename
  }

  const path = media.url.split("?")[0]
  const encodedName = path.split("/").pop() || media.url

  try {
    return decodeURIComponent(encodedName)
  } catch {
    return encodedName
  }
}
