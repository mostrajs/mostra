import { type APIRequestContext, expect } from "@playwright/test"

/**
 * Edits a document through the Admin API, as the signed-in user, for a state a create does not allow.
 *
 * @param request - The requests of the test's page, which carry its session.
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @param values - The fields and areas to change, with `mostra_base_version`, the number of the version they
 * change, `1` right after a create.
 */
export const updateDocument = async (
  request: APIRequestContext,
  collection: string,
  id: string,
  values: Record<string, unknown>
): Promise<void> => {
  const response = await request.post(
    `/admin/cms/collections/${collection}/documents/${id}`,
    { data: values }
  )

  expect(response.status(), await response.text()).toBe(200)
}
