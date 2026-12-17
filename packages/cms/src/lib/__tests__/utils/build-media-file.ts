/**
 * Builds a record the File Module would answer for a key.
 *
 * @param id - The file's key.
 * @returns The record.
 */
export const buildMediaFile = (id: string) => ({
  id,
  url: `http://localhost/static/${id}`,
})
