import { type APIRequestContext, expect } from "@playwright/test"
import { buildMediaFile, type MediaFileOptions } from "../page/build-media-file"

/**
 * Uploads a file through the Admin API, as the signed-in user, for the library to list.
 *
 * @param request - The requests of the test's page, which carry its session.
 * @param filename - The file's name.
 * @param options - Its type and size, a small PNG when left out.
 * @returns The file's id.
 */
export const uploadMedia = async (
  request: APIRequestContext,
  filename: string,
  options?: MediaFileOptions
): Promise<string> => {
  const response = await request.post("/admin/cms/media", {
    multipart: { file: buildMediaFile(filename, options) },
  })

  expect(response.status(), await response.text()).toBe(200)

  return (await response.json()).media.id
}
