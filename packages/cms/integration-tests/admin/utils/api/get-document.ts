import { type APIRequestContext, expect } from "@playwright/test"

/**
 * Gets a document through the Admin API, as the signed-in user.
 *
 * @param request - The requests of the test's page, which carry its session.
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @returns The answer, with the document's row and its blocks.
 */
export const getDocument = async (
  request: APIRequestContext,
  collection: string,
  id: string
): Promise<{ document: Record<string, unknown> }> => {
  const response = await request.get(
    `/admin/cms/collections/${collection}/documents/${id}`
  )

  expect(response.status(), await response.text()).toBe(200)

  return response.json()
}
