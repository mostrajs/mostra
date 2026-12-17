import { type APIRequestContext, expect } from "@playwright/test"

/**
 * Gets the one document of a singleton through the Admin API, as the signed-in user.
 *
 * @param request - The requests of the test's page, which carry its session.
 * @param collection - The singleton's slug. An earlier scenario of the file has saved its document.
 * @returns The document's row, as the list answers it.
 */
export const getSingletonDocument = async (
  request: APIRequestContext,
  collection: string
): Promise<{ id: string } & Record<string, unknown>> => {
  const response = await request.get(
    `/admin/cms/collections/${collection}/documents`
  )

  expect(response.status(), await response.text()).toBe(200)

  const { documents } = await response.json()
  expect(documents).toHaveLength(1)

  return documents[0]
}
