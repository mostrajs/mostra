import { type APIRequestContext, expect } from "@playwright/test"

/**
 * Publishes a document's latest version through the Admin API, as the signed-in user.
 *
 * @param request - The requests of the test's page, which carry its session.
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @param baseVersion - The number of its latest version, `1` right after a create.
 */
export const publishDocument = async (
  request: APIRequestContext,
  collection: string,
  id: string,
  baseVersion: number
): Promise<void> => {
  const response = await request.post(
    `/admin/cms/collections/${collection}/documents/${id}/publish`,
    { data: { mostra_base_version: baseVersion } }
  )

  expect(response.status(), await response.text()).toBe(200)
}
