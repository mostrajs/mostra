/** What the test client answers, for a refused request too. */
type TestResponse = { status: number; data: Record<string, any> }

/**
 * Gets the response of a request, a refused one included, whose error the test client throws.
 *
 * @param request - The request, sent by the test client.
 * @returns The response.
 */
export const getResponse = (
  request: Promise<TestResponse>
): Promise<TestResponse> =>
  request.catch((error: { response: TestResponse }) => error.response)
