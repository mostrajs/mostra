import { type APIRequestContext, expect } from "@playwright/test"

/**
 * Creates a document through the Admin API, as the signed-in user, for a test to start from.
 *
 * @param request - The requests of the test's page, which carry its session.
 * @param collection - The collection's slug.
 * @param document - The document's fields and areas.
 * @returns The document, as the route answers it.
 */
export const createDocument = async (
  request: APIRequestContext,
  collection: string,
  document: Record<string, unknown>
): Promise<{ id: string } & Record<string, unknown>> => {
  const response = await request.post(
    `/admin/cms/collections/${collection}/documents`,
    { data: document }
  )

  expect(response.status(), await response.text()).toBe(200)

  return (await response.json()).document
}
