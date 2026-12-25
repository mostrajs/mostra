/** What the test client's `post` takes and answers. */
type TestApi = {
  post: (
    url: string,
    body: Record<string, unknown>,
    options: { headers: Record<string, string> }
  ) => Promise<{ data: Record<string, any> }>
}

/**
 * Creates a post with a card grid holding a card, as its version 1.
 *
 * @param api - The test client.
 * @param admin - The admin's request options.
 * @returns The post's id and the ids of its blocks.
 */
export const createPostWithGrid = async (
  api: TestApi,
  admin: { headers: Record<string, string> }
) => {
  const { document } = (
    await api.post(
      "/admin/cms/collections/post/documents",
      {
        title: "Bean stew",
        notes: "Simmer",
        sections: [
          {
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [{ mostra_block_type: "card", title: "Sharp" }],
          },
        ],
      },
      admin
    )
  ).data
  const [grid] = document.sections

  return {
    id: document.id as string,
    gridId: grid.id as string,
    cardId: grid.items[0].id as string,
  }
}
