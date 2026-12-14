/**
 * Where files are public: an address the file key is appended to, or a function that builds the URL
 * from the key, encoded per segment.
 */
export type PublicUrl = string | ((encodedKey: string) => string)

/**
 * Builds a file's public URL from its key. The key is encoded per segment as `@medusajs/file-s3`
 * (2.22.7, `upload`) encodes it, so the URL matches the one the file provider answers on upload, then
 * appended to the address or handed to the function.
 *
 * @param publicUrl - The address or the function.
 * @param key - The file key.
 * @returns The URL.
 */
export const formatPublicUrl = (publicUrl: PublicUrl, key: string): string => {
  const encodedKey = key.split("/").map(encodeURIComponent).join("/")

  if (typeof publicUrl === "function") {
    return publicUrl(encodedKey)
  }

  return `${publicUrl.replace(/\/+$/, "")}/${encodedKey}`
}
