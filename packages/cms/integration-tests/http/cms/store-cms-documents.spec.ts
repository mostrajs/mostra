import type {
  ICachingModuleService,
  IFileModuleService,
} from "@medusajs/framework/types"
import { Modules, TRANSLATION_LIST_CACHE_TAG } from "@medusajs/framework/utils"
import { batchTranslationsWorkflow } from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { formatCollectionCacheTag } from "../../../src/lib/cache/format-collection-cache-tag"
import { TEST_CONTENT_MODULE } from "../../modules/test-content"
import type TestContentModuleService from "../../modules/test-content/service"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { createStoreHeaders } from "../../utils/store"
import { createGermanTranslations } from "../../utils/translations"
import { DocumentStatus } from "../../../src/lib"

jest.setTimeout(60 * 1000)

/**
 * Builds a rich text document of one paragraph.
 *
 * @param text - The paragraph's text.
 * @returns The document.
 */
const buildRichText = (text: string) => ({
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text, format: 0 }] },
    ],
  },
})

/** An image with text's body. */
const HOT = buildRichText("Hot")

type Headers = { headers: Record<string, string> }

/**
 * `GET /store/cms/:collection`, `/:collection/:id` and `/:collection/slug/:slug`: published posts in
 * the store's shape, by id, by slug and in a list, with their blocks, a block's area, an image and rich text;
 * a draft, an unpublished and a deleted post never served; paging and its limits; the relation paths a
 * host adds to `req.allowed`, which the test plugin `integration-tests/plugins/test-host` adds; the filters of each
 * kind of field, one value or a list, with their count and pages; the query keys the
 * routes refuse; the publishable key; the cached reads answering every write at once, a draft of a
 * published post left out until it is published; and the reads in a language, through `?locale=` or
 * `x-medusa-locale`, of translations written through Medusa's `batchTranslationsWorkflow`. `store: false` and a collection without a slug field
 * wait for the second collection of 1i.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let content: TestContentModuleService
    let admin: Headers
    let store: Headers
    const createdKeys: string[] = []

    beforeEach(async () => {
      content =
        getContainer().resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
      admin = await createAdminHeaders(getContainer())
      store = await createStoreHeaders(getContainer())

      // The database is emptied between tests without events, so the cache is cleared by hand.
      await getContainer()
        .resolve<ICachingModuleService>(Modules.CACHING)
        .clear({
          tags: [
            formatCollectionCacheTag({ key: "TestPost" }),
            formatCollectionCacheTag({ key: "TestPostTag" }),
            TRANSLATION_LIST_CACHE_TAG,
          ],
        })
    })

    afterEach(async () => {
      await getContainer()
        .resolve<IFileModuleService>(Modules.FILE)
        .deleteFiles(createdKeys.splice(0))
    })

    /**
     * Reads a store route, answering an error's response instead of throwing it.
     *
     * @param url - The route.
     * @param headers - The request's headers; the store's key by default.
     * @returns The response.
     */
    const fetchStoreRoute = (url: string, headers: Headers = store) =>
      getResponse(api.get(url, headers))

    /**
     * Creates a post through the Admin and publishes it.
     *
     * @param document - The post's columns and areas.
     * @returns Its id and its latest version's number.
     */
    const publishPost = async (document: Record<string, unknown>) => {
      const created = (
        await api.post(
          "/admin/cms/collections/post/documents",
          { notes: "Simmer", ...document },
          admin
        )
      ).data
      const published = (
        await api.post(
          `/admin/cms/collections/post/documents/${created.document.id}/publish`,
          { mostra_base_version: created.latest_version.version },
          admin
        )
      ).data

      return {
        id: created.document.id as string,
        version: published.latest_version.version as number,
      }
    }

    describe("GET /store/cms/:collection/:id, /slug/:slug and the list", () => {
      it("serves a project's own status and block type beside the plugin's", async () => {
        const post = await publishPost({
          title: "Bean stew",
          status: DocumentStatus.DRAFT,
          sections: [
            {
              mostra_block_type: "card_grid",
              title: "Chop",
              items: [
                {
                  mostra_block_type: "card",
                  title: "Sharp",
                  block_type: "hint",
                },
              ],
            },
          ],
        })

        const { status, data } = await fetchStoreRoute(
          `/store/cms/post/${post.id}`
        )

        expect(status).toBe(200)
        expect(data.document.status).toBe("draft")
        expect(data.document.sections[0].items).toEqual([
          {
            id: expect.stringMatching(/^tcard_/),
            mostra_block_type: "card",
            title: "Sharp",
            block_type: "hint",
          },
        ])
      })

      it("serves a published post in the store's shape by id, by slug and in a list", async () => {
        const image = await getContainer()
          .resolve<IFileModuleService>(Modules.FILE)
          .createFiles({
            filename: "image-text.png",
            mimeType: "image/png",
            content: Buffer.from("png bytes").toString("base64"),
            access: "public",
          })
        createdKeys.push(image.id)
        const post = await publishPost({
          title: "Bean stew",
          body: HOT,
          sections: [
            {
              mostra_block_type: "card_grid",
              title: "Chop",
              items: [{ mostra_block_type: "card", title: "Sharp" }],
            },
            { mostra_block_type: "image_text", body: HOT, image: image.id },
          ],
        })

        const byId = await fetchStoreRoute(`/store/cms/post/${post.id}`)
        const bySlug = await fetchStoreRoute("/store/cms/post/slug/bean-stew")
        const list = await fetchStoreRoute("/store/cms/post")

        expect(byId.status).toBe(200)
        expect(byId.data.document).toEqual(
          expect.objectContaining({
            id: post.id,
            title: "Bean stew",
            slug: "bean-stew",
            body: HOT,
            mostra_published_at: expect.any(String),
            updated_at: expect.any(String),
            sections: [
              {
                id: expect.stringMatching(/^tcgrid_/),
                mostra_block_type: "card_grid",
                title: "Chop",
                items: [
                  {
                    id: expect.stringMatching(/^tcard_/),
                    mostra_block_type: "card",
                    title: "Sharp",
                    block_type: null,
                  },
                ],
              },
              {
                id: expect.stringMatching(/^timgtx_/),
                mostra_block_type: "image_text",
                body: HOT,
                image: { id: image.id, url: image.url },
              },
            ],
          })
        )
        expect(byId.data.document.mostra_status).toBe("published")
        for (const key of [
          "notes",
          "mostra_created_by",
          "mostra_updated_by",
          "created_at",
          "deleted_at",
          "mostra_areas",
        ]) {
          expect(byId.data.document).not.toHaveProperty(key)
        }
        expect(bySlug.data).toEqual(byId.data)
        expect(list.data).toEqual({
          documents: [
            expect.objectContaining({ id: post.id, title: "Bean stew" }),
          ],
          count: 1,
          limit: 20,
          offset: 0,
        })
        expect(list.data.documents[0]).not.toHaveProperty("sections")
      })

      it("answers the authorship only when fields name it", async () => {
        const post = await publishPost({ title: "Bean stew" })

        const byDefault = await fetchStoreRoute(`/store/cms/post/${post.id}`)
        const named = await fetchStoreRoute(
          `/store/cms/post/${post.id}?fields=+mostra_created_by,+mostra_updated_by`
        )

        expect(byDefault.data.document).not.toHaveProperty("mostra_created_by")
        expect(named.data.document).toMatchObject({
          mostra_created_by: expect.stringMatching(/^user_/),
          mostra_updated_by: expect.stringMatching(/^user_/),
        })
      })

      it("never serves a draft, an unpublished or a deleted post", async () => {
        const draft = (
          await api.post(
            "/admin/cms/collections/post/documents",
            { title: "Draft stew", notes: "Simmer" },
            admin
          )
        ).data.document
        const unpublished = await publishPost({ title: "Gone stew" })
        const deleted = await publishPost({ title: "Lost stew" })

        await api.post(
          `/admin/cms/collections/post/documents/${unpublished.id}/unpublish`,
          {},
          admin
        )
        await api.delete(
          `/admin/cms/collections/post/documents/${deleted.id}`,
          admin
        )

        for (const url of [
          `/store/cms/post/${draft.id}`,
          "/store/cms/post/slug/draft-stew",
          `/store/cms/post/${unpublished.id}`,
          `/store/cms/post/${deleted.id}`,
          "/store/cms/post/slug/lost-stew",
        ]) {
          expect((await fetchStoreRoute(url)).status).toBe(404)
        }
        expect(
          (await fetchStoreRoute("/store/cms/post")).data.documents
        ).toEqual([])
      })

      it("pages the newest published first, counting every published post", async () => {
        await content.createTestPosts(
          [1, 2, 3].map((day) => ({
            title: `Soup ${day}`,
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date(`2026-11-0${day}T10:00:00.000Z`),
          }))
        )
        await content.createTestPosts([{ title: "Draft", notes: "Simmer" }])

        const page = await fetchStoreRoute("/store/cms/post?limit=2&offset=1")

        expect(page.data).toMatchObject({ count: 3, limit: 2, offset: 1 })
        expect(
          page.data.documents.map(({ title }: { title: string }) => title)
        ).toEqual(["Soup 2", "Soup 1"])
      })

      it.each([
        ["a limit over 100", "/store/cms/post?limit=101"],
        ["a key the list does not take", "/store/cms/post?nope=1"],
        ["a key a document does not take", "/store/cms/post/tpost_1?limit=1"],
      ])("answers 400 to %s", async (_label, url) => {
        expect((await fetchStoreRoute(url)).status).toBe(400)
      })

      it("answers 400 without a publishable key", async () => {
        expect(
          (await fetchStoreRoute("/store/cms/post", { headers: {} })).status
        ).toBe(400)
      })

      it("answers 404 for an unknown collection", async () => {
        expect((await fetchStoreRoute("/store/cms/nope")).status).toBe(404)
      })
    })

    describe("fields and order", () => {
      /**
       * Publishes a post with two card grids, the first holding a card, and an image with text.
       *
       * @param title - Its title.
       * @returns Its id.
       */
      const publishPostWithBlocks = async (title: string) =>
        (
          await publishPost({
            title,
            sections: [
              {
                mostra_block_type: "card_grid",
                title: "Chop",
                items: [{ mostra_block_type: "card", title: "Sharp" }],
              },
              { mostra_block_type: "image_text", body: HOT },
              { mostra_block_type: "card_grid", title: "Cook" },
            ],
          })
        ).id

      it("answers only the columns selected, id always", async () => {
        const id = await publishPostWithBlocks("Bean stew")

        const answer = await fetchStoreRoute(
          `/store/cms/post/${id}?fields=title`
        )

        expect(answer.data.document).toEqual({ id, title: "Bean stew" })
      })

      it("answers a list with its areas when fields add them", async () => {
        const id = await publishPostWithBlocks("Bean stew")

        const list = await fetchStoreRoute(
          "/store/cms/post?fields=title,*sections"
        )

        expect(list.data.documents).toEqual([
          {
            id,
            title: "Bean stew",
            sections: [
              expect.objectContaining({
                mostra_block_type: "card_grid",
                title: "Chop",
              }),
              expect.objectContaining({
                mostra_block_type: "image_text",
                body: HOT,
              }),
              expect.objectContaining({
                mostra_block_type: "card_grid",
                title: "Cook",
              }),
            ],
          },
        ])
      })

      it("answers only the block types and fields selected, through a block's areas", async () => {
        const id = await publishPostWithBlocks("Bean stew")

        const cardGrids = await fetchStoreRoute(
          `/store/cms/post/${id}?fields=sections.card_grid.title`
        )
        const cards = await fetchStoreRoute(
          `/store/cms/post/${id}?fields=sections.card_grid.items.card.title`
        )

        expect(cardGrids.data.document).toEqual({
          id,
          sections: [
            {
              id: expect.any(String),
              mostra_block_type: "card_grid",
              title: "Chop",
            },
            {
              id: expect.any(String),
              mostra_block_type: "card_grid",
              title: "Cook",
            },
          ],
        })
        expect(cards.data.document.sections).toEqual([
          {
            id: expect.any(String),
            mostra_block_type: "card_grid",
            items: [
              {
                id: expect.any(String),
                mostra_block_type: "card",
                title: "Sharp",
              },
            ],
          },
          { id: expect.any(String), mostra_block_type: "card_grid", items: [] },
        ])
      })

      it("never answers a hidden field, even when fields name it", async () => {
        const id = await publishPostWithBlocks("Bean stew")

        const document = await fetchStoreRoute(
          `/store/cms/post/${id}?fields=title,notes`
        )

        expect(document.data.document).toEqual({ id, title: "Bean stew" })
      })

      it("orders a list by a public column", async () => {
        await publishPost({ title: "Apple pie" })
        await publishPost({ title: "Bean stew" })

        const listTitles = async (order: string) =>
          (
            await fetchStoreRoute(`/store/cms/post?order=${order}&fields=title`)
          ).data.documents.map(({ title }: { title: string }) => title)

        expect(await listTitles("title")).toEqual(["Apple pie", "Bean stew"])
        expect(await listTitles("-title")).toEqual(["Bean stew", "Apple pie"])
      })

      it.each([
        ["an order on rich text", "/store/cms/post?order=body"],
        ["an order on an area", "/store/cms/post?order=sections"],
        [
          "an area on a list of more than 50",
          "/store/cms/post?fields=*sections&limit=51",
        ],
      ])("answers 400 to %s", async (_label, url) => {
        expect((await fetchStoreRoute(url)).status).toBe(400)
      })

      it("answers 400 to a block path deeper than the relations limit", async () => {
        const id = await publishPostWithBlocks("Bean stew")

        const deep = await fetchStoreRoute(
          `/store/cms/post/${id}?fields=sections.card_grid.items.card_grid.items.card.title`
        )

        expect(deep.status).toBe(400)
      })
    })

    describe("relation paths a host allows", () => {
      /**
       * Creates a post in a status, published on a day of November when it is published.
       *
       * @param title - Its title.
       * @param status - Its status.
       * @param post - Its other columns and its tags.
       * @returns Its id.
       */
      const createPost = async (
        title: string,
        status: DocumentStatus,
        post: Record<string, unknown> = {}
      ) => {
        const [created] = await content.createTestPosts([
          {
            title,
            notes: "Simmer",
            mostra_status: status,
            mostra_published_at:
              status === "published"
                ? new Date("2026-11-01T10:00:00.000Z")
                : null,
            ...post,
          },
        ])

        return created.id
      }

      it("answers a tag's published posts only, with the tags' count and pages as without fields", async () => {
        const [soup, stew] = await content.createTestPostTags([
          {
            name: "Soup",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date("2026-11-02T10:00:00.000Z"),
          },
          {
            name: "Stew",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date("2026-11-01T10:00:00.000Z"),
          },
        ])
        await createPost("Bean stew", DocumentStatus.PUBLISHED, {
          tags: [soup.id, stew.id],
        })
        await createPost("Draft soup", DocumentStatus.DRAFT, {
          tags: [soup.id],
        })
        const deleted = await createPost("Old soup", DocumentStatus.PUBLISHED, {
          tags: [soup.id],
        })
        await content.softDeleteTestPosts([deleted])

        const withPosts = await fetchStoreRoute(
          "/store/cms/post_tag?fields=+posts.title&limit=1"
        )
        const withoutFields = await fetchStoreRoute(
          "/store/cms/post_tag?limit=1"
        )

        expect(withPosts.data).toMatchObject({
          count: 2,
          limit: 1,
          offset: 0,
        })
        expect(withPosts.data.count).toBe(withoutFields.data.count)
        expect(withPosts.data.documents[0].id).toBe(soup.id)
        expect(withoutFields.data.documents[0].id).toBe(soup.id)
        expect(
          withPosts.data.documents[0].posts.map(
            ({ title }: { title: string }) => title
          )
        ).toEqual(["Bean stew"])
      })

      it("answers null for a draft related post, keeping its id", async () => {
        const draft = await createPost("Draft stock", DocumentStatus.DRAFT)
        const post = await createPost("Bean stew", DocumentStatus.PUBLISHED, {
          related_post_id: draft,
        })

        const page = await fetchStoreRoute(
          "/store/cms/post?fields=+related_post.title"
        )

        expect(page.data.documents).toEqual([
          expect.objectContaining({
            id: post,
            related_post_id: draft,
            related_post: null,
          }),
        ])
      })

      /**
       * Creates tags, each published on a day of November unless it is a draft.
       *
       * @param tags - Each tag's name and whether it is a draft.
       * @returns Their ids, in the order given.
       */
      const createTags = async (tags: { name: string; draft?: boolean }[]) => {
        const created = await content.createTestPostTags(
          tags.map(({ name, draft }) => ({
            name,
            mostra_status: draft ? ("draft" as const) : ("published" as const),
            mostra_published_at: draft
              ? null
              : new Date("2026-11-01T10:00:00.000Z"),
          }))
        )

        return created.map(({ id }) => id)
      }

      /**
       * Sorts the tags of an answer by their name, as a pivot keeps no order.
       *
       * @param tags - The tags answered.
       * @returns The tags, sorted.
       */
      const sortByName = (tags: { name: string }[]) =>
        [...tags].sort((first, second) => first.name.localeCompare(second.name))

      it("answers a post's published tags with their name, and the key of ids of those tags", async () => {
        const [soup, stew, old] = await createTags([
          { name: "Soup" },
          { name: "Stew" },
          { name: "Old", draft: true },
        ])
        const post = await createPost("Bean stew", DocumentStatus.PUBLISHED, {
          tags: [soup, stew, old],
        })

        const withNames = await fetchStoreRoute(
          "/store/cms/post?fields=title,tag_ids,tags.name"
        )
        const idsOnly = await fetchStoreRoute(
          "/store/cms/post?fields=title,tag_ids"
        )

        expect(withNames.status).toBe(200)
        expect(withNames.data.documents).toHaveLength(1)
        const [document] = withNames.data.documents
        expect(document).toEqual({
          id: post,
          title: "Bean stew",
          tag_ids: [soup, stew].sort(),
          tags: expect.any(Array),
        })
        expect(sortByName(document.tags)).toEqual([
          {
            id: soup,
            name: "Soup",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: "2026-11-01T10:00:00.000Z",
            updated_at: expect.any(String),
          },
          {
            id: stew,
            name: "Stew",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: "2026-11-01T10:00:00.000Z",
            updated_at: expect.any(String),
          },
        ])
        expect(idsOnly.data.documents[0].tag_ids).toEqual(
          [soup, stew, old].sort()
        )
      })

      it("answers a whole related post with its media and rich text, without its hidden field, status or area", async () => {
        const image = await getContainer()
          .resolve<IFileModuleService>(Modules.FILE)
          .createFiles({
            filename: "stock.png",
            mimeType: "image/png",
            content: Buffer.from("png bytes").toString("base64"),
            access: "public",
          })
        createdKeys.push(image.id)
        const stock = await createPost("Stock", DocumentStatus.PUBLISHED, {
          cover: image.id,
          body: JSON.stringify(HOT),
        })
        await createPost("Bean stew", DocumentStatus.PUBLISHED, {
          related_post_id: stock,
        })

        const page = await fetchStoreRoute(
          "/store/cms/post?fields=title,*related_post&order=title"
        )

        expect(page.status).toBe(200)
        const related = page.data.documents[0].related_post
        expect(related).toEqual(
          expect.objectContaining({
            id: stock,
            title: "Stock",
            cover: { id: image.id, url: image.url },
            body: HOT,
            related_post_id: null,
            mostra_published_at: "2026-11-01T10:00:00.000Z",
          })
        )
        expect(related.mostra_status).toBe("published")
        for (const key of [
          "notes",
          "sections",
          "tag_ids",
          "mostra_created_by",
        ]) {
          expect(related).not.toHaveProperty(key)
        }
      })

      it("drops a hidden field of a related post and a path two levels deep", async () => {
        const stock = await createPost("Stock", DocumentStatus.PUBLISHED)
        const [soup] = await createTags([{ name: "Soup" }])
        await createPost("Bean stew", DocumentStatus.PUBLISHED, {
          related_post_id: stock,
          tags: [soup],
        })

        const page = await fetchStoreRoute(
          "/store/cms/post?fields=title,related_post.notes,tags.posts.title&order=title"
        )

        expect(page.status).toBe(200)
        expect(page.data.documents[0]).toEqual({
          id: expect.any(String),
          title: "Bean stew",
        })
      })

      it("answers the same tags on the single document's route as on the list", async () => {
        const [soup, old] = await createTags([
          { name: "Soup" },
          { name: "Old", draft: true },
        ])
        const post = await createPost("Bean stew", DocumentStatus.PUBLISHED, {
          tags: [soup, old],
        })

        const byId = await fetchStoreRoute(
          `/store/cms/post/${post}?fields=+tags.name`
        )
        const list = await fetchStoreRoute("/store/cms/post?fields=+tags.name")

        expect(byId.status).toBe(200)
        expect(byId.data.document.tags).toEqual([
          expect.objectContaining({ id: soup, name: "Soup" }),
        ])
        expect(byId.data.document.tags).toEqual(list.data.documents[0].tags)
      })
    })

    describe("filters", () => {
      it("lists only the posts whose filterable boolean matches", async () => {
        const featured = await publishPost({
          title: "Bean stew",
          featured: true,
        })
        const meat = await publishPost({ title: "Beef stew", featured: false })

        const listIds = async (query: string) =>
          (
            await fetchStoreRoute(`/store/cms/post?${query}`)
          ).data.documents.map(({ id }: { id: string }) => id)

        expect(await listIds("featured=true")).toEqual([featured.id])
        expect(await listIds("featured=false")).toEqual([meat.id])
        expect(
          (await fetchStoreRoute("/store/cms/post?featured=true")).data.count
        ).toBe(1)
      })

      /**
       * Creates published posts to filter: each with a status, keywords, tags and a related post, the
       * newest published last, so a list answers them from the last to the first.
       *
       * @returns The tags' and the posts' ids, in the order created.
       */
      const createFilteredPosts = async () => {
        const tags = (
          await content.createTestPostTags([
            { name: "Soup" },
            { name: "Stew" },
            { name: "Salad" },
          ])
        ).map(({ id }) => id)

        /**
         * Creates a post published on a day of November.
         *
         * @param day - The day it was published.
         * @param post - Its columns and tags.
         * @returns Its id.
         */
        const createPost = async (
          day: number,
          post: Record<string, unknown>
        ) => {
          const [created] = await content.createTestPosts([
            {
              title: `Post ${day}`,
              notes: "Simmer",
              mostra_status: DocumentStatus.PUBLISHED,
              mostra_published_at: new Date(`2026-11-0${day}T10:00:00.000Z`),
              published_on: new Date(`2026-10-0${day}T18:00:00.000Z`),
              ...post,
            },
          ])

          return created.id
        }

        const first = await createPost(1, {
          status: "reviewed",
          keywords: ["quick"],
          tags: [tags[0]],
        })
        const second = await createPost(2, {
          status: DocumentStatus.DRAFT,
          keywords: ["cheap", "quick"],
          tags: [tags[0], tags[1]],
          related_post_id: first,
        })
        const third = await createPost(3, {
          keywords: ["slow"],
          tags: [tags[2]],
          related_post_id: first,
        })
        const fourth = await createPost(4, { related_post_id: second })

        return { tags, posts: [first, second, third, fourth] }
      }

      /**
       * Lists the ids of the published posts a store query answers.
       *
       * @param query - The list's query.
       * @returns The ids, in the list's order.
       */
      const listPostIds = async (query: string) =>
        (await fetchStoreRoute(`/store/cms/post?${query}`)).data.documents.map(
          ({ id }: { id: string }) => id
        )

      it("lists the posts that hold a filter's value, or any value of its list, for each kind of field", async () => {
        const { tags, posts } = await createFilteredPosts()
        const [first, second, third, fourth] = posts

        expect(await listPostIds(`tag_ids=${tags[0]}`)).toEqual([second, first])
        expect(
          await listPostIds(`tag_ids[]=${tags[1]}&tag_ids[]=${tags[2]}`)
        ).toEqual([third, second])
        expect(await listPostIds(`related_post_id=${first}`)).toEqual([
          third,
          second,
        ])
        expect(
          await listPostIds(
            `related_post_id[]=${first}&related_post_id[]=${second}`
          )
        ).toEqual([fourth, third, second])
        expect(await listPostIds("status=reviewed")).toEqual([first])
        expect(await listPostIds("status[]=reviewed&status[]=draft")).toEqual([
          second,
          first,
        ])
        expect(await listPostIds("keywords=quick")).toEqual([second, first])
        expect(await listPostIds("keywords[]=cheap&keywords[]=slow")).toEqual([
          third,
          second,
        ])
      })

      it("lists the posts that match any filter of $or, each once", async () => {
        const { tags, posts } = await createFilteredPosts()
        const [first, second, third] = posts

        expect(
          await listPostIds(
            `$or[0][status]=reviewed&$or[1][tag_ids]=${tags[2]}&$or[2][tag_ids]=${tags[0]}`
          )
        ).toEqual([third, second, first])
      })

      it("lists the posts published in a range of dates", async () => {
        const { posts } = await createFilteredPosts()
        const [, second, third] = posts

        expect(
          await listPostIds(
            "published_on[$gte]=2026-10-02&published_on[$lt]=2026-10-04"
          )
        ).toEqual([third, second])
      })

      it("lists the posts published on a date, or on any date but it", async () => {
        const { posts } = await createFilteredPosts()
        const [first, second, third, fourth] = posts

        expect(
          await listPostIds("published_on=2026-10-02T18:00:00.000Z")
        ).toEqual([second])
        expect(
          await listPostIds("published_on[$ne]=2026-10-02T18:00:00.000Z")
        ).toEqual([fourth, third, first])
        expect(
          await listPostIds(
            "published_on[$in][]=2026-10-01T18:00:00.000Z&published_on[$in][]=2026-10-03T18:00:00.000Z"
          )
        ).toEqual([third, first])
        expect(await listPostIds("published_on[$gt]=2026-10-03")).toEqual([
          fourth,
          third,
        ])
        expect(
          await listPostIds("published_on[$lte]=2026-10-02T18:00:00Z")
        ).toEqual([second, first])
      })

      it("lists the posts that match every filter of $and", async () => {
        const { posts } = await createFilteredPosts()
        const [first, second] = posts

        expect(
          await listPostIds("$and[0][keywords]=quick&$and[1][status]=reviewed")
        ).toEqual([first])
        expect(
          await listPostIds(
            "$and[0][published_on][$gte]=2026-10-02&$and[1][published_on][$lt]=2026-10-03"
          )
        ).toEqual([second])
      })

      it("combines $or with a filter at the top level", async () => {
        const { tags, posts } = await createFilteredPosts()
        const [first, second] = posts

        expect(
          await listPostIds(
            `keywords=quick&$or[0][status]=reviewed&$or[1][tag_ids]=${tags[1]}`
          )
        ).toEqual([second, first])
        expect(
          await listPostIds(
            `keywords=slow&$or[0][status]=reviewed&$or[1][tag_ids]=${tags[1]}`
          )
        ).toEqual([])
      })

      it("drops an unknown key inside $or, with the item it leaves empty", async () => {
        const { posts } = await createFilteredPosts()
        const [first] = posts

        expect(
          await listPostIds("$or[0][foo]=1&$or[1][status]=reviewed")
        ).toEqual([first])
      })

      it("drops the status inside $or, so a draft stays out", async () => {
        const published = await publishPost({ title: "Bean stew" })
        await content.createTestPosts([
          {
            title: "Draft stew",
            notes: "Simmer",
            mostra_status: DocumentStatus.DRAFT,
          },
        ])

        expect(await listPostIds("$or[0][mostra_status]=draft")).toEqual([
          published.id,
        ])
      })

      it("filters by nothing when $or keeps no item, and drops a $or nested in $and", async () => {
        const { posts } = await createFilteredPosts()

        expect(await listPostIds("$or[0][foo]=1")).toHaveLength(posts.length)
        expect(
          await listPostIds("$and[0][$or][0][status]=reviewed")
        ).toHaveLength(posts.length)
      })

      it("counts and pages the posts a label or a tag matches, each once", async () => {
        const { tags, posts } = await createFilteredPosts()
        const [first] = posts

        const byLabel = await fetchStoreRoute(
          "/store/cms/post?keywords[]=quick&keywords[]=cheap&limit=1&offset=1"
        )
        const byTag = await fetchStoreRoute(
          `/store/cms/post?tag_ids[]=${tags[0]}&tag_ids[]=${tags[1]}&limit=1&offset=1`
        )

        for (const page of [byLabel, byTag]) {
          expect(page.data).toMatchObject({ count: 2, limit: 1, offset: 1 })
          expect(
            page.data.documents.map(({ id }: { id: string }) => id)
          ).toEqual([first])
        }
      })

      it("answers every tag of a post a tag filter matches", async () => {
        const { tags, posts } = await createFilteredPosts()

        const page = await fetchStoreRoute(
          `/store/cms/post?tag_ids=${tags[1]}&fields=id,tag_ids`
        )

        expect(page.data.documents).toEqual([
          { id: posts[1], tag_ids: [tags[0], tags[1]].sort() },
        ])
      })

      it("answers an empty page for a value no post holds", async () => {
        await createFilteredPosts()

        const page = await fetchStoreRoute("/store/cms/post?keywords=spicy")

        expect(page.data).toMatchObject({ count: 0, documents: [] })
      })

      it.each([
        ["a value that is no boolean", "/store/cms/post?featured=maybe"],
        ["a field that is not filterable", "/store/cms/post?title=Soup"],
        ["an empty value", "/store/cms/post?tag_ids="],
        ["a list that holds an empty value", "/store/cms/post?status[]="],
        ["an unknown key", "/store/cms/post?foo=1"],
        ["$or that is no list", "/store/cms/post?$or=1"],
        ["$and that is no list", "/store/cms/post?$and=1"],
        [
          "a date that is no date",
          "/store/cms/post?published_on[$gte]=yesterday",
        ],
        ["the status", "/store/cms/post?mostra_status=draft"],
        ["the deletion date", "/store/cms/post?deleted_at[$exists]=true"],
        ["an operator on a boolean", "/store/cms/post?featured[$ne]=true"],
        ["an operator on a select", "/store/cms/post?status[$ne]=reviewed"],
        [
          "an unknown operator on a date",
          "/store/cms/post?published_on[$foo]=2026-10-01",
        ],
        ["$like on a date", "/store/cms/post?published_on[$like]=2026-10-01"],
        ["$ilike on a date", "/store/cms/post?published_on[$ilike]=2026-10-01"],
        ["$re on a date", "/store/cms/post?published_on[$re]=2026-10-01"],
        [
          "$contains on a date",
          "/store/cms/post?published_on[$contains]=2026-10-01",
        ],
      ])("answers 400 to %s", async (_label, url) => {
        expect((await fetchStoreRoute(url)).status).toBe(400)
      })
    })

    describe("a relation's filter", () => {
      /**
       * Creates published tags, the first published last, so the list answers them in this order.
       *
       * @param names - Their names.
       * @returns Their ids.
       */
      const createOrderedTags = async (names: string[]) => {
        const created = await content.createTestPostTags(
          names.map((name, index) => ({
            name,
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date(
              `2026-11-${String(names.length - index).padStart(2, "0")}T10:00:00.000Z`
            ),
          }))
        )

        return created.map(({ id }) => id)
      }

      /**
       * Creates a post in a status with its tags.
       *
       * @param status - Its status.
       * @param post - Its other columns and its tags.
       * @returns Its id.
       */
      const createTaggedPost = async (
        status: DocumentStatus,
        post: Record<string, unknown>
      ) => {
        const [created] = await content.createTestPosts([
          {
            title: "Post",
            notes: "Simmer",
            mostra_status: status,
            ...post,
          },
        ])

        return created.id
      }

      /**
       * Lists the ids of the tags a store query answers.
       *
       * @param query - The list's query.
       * @returns The ids, in the list's order.
       */
      const listTagIds = async (query: string) =>
        (
          await fetchStoreRoute(`/store/cms/post_tag?${query}`)
        ).data.documents.map(({ id }: { id: string }) => id)

      /**
       * Lists the ids of the posts a store query answers, sorted, as these posts share no publish
       * date to order them by.
       *
       * @param query - The list's query.
       * @returns The ids, sorted.
       */
      const listSortedPostIds = async (query: string) =>
        (await fetchStoreRoute(`/store/cms/post?${query}`)).data.documents
          .map(({ id }: { id: string }) => id)
          .sort()

      /**
       * Creates posts related through `related_post`, as a page points at its parent: a published
       * featured base published in October, a draft featured one, and a published post pointing at each, and a
       * published post that only a draft points at.
       *
       * @returns The posts' ids.
       */
      const createRelatedPosts = async () => {
        const base = await createTaggedPost(DocumentStatus.PUBLISHED, {
          featured: true,
          published_on: new Date("2026-10-05T18:00:00.000Z"),
        })
        const drafted = await createTaggedPost(DocumentStatus.DRAFT, {
          featured: true,
        })
        const lonely = await createTaggedPost(DocumentStatus.PUBLISHED, {})
        const toBase = await createTaggedPost(DocumentStatus.PUBLISHED, {
          related_post_id: base,
        })
        const toDrafted = await createTaggedPost(DocumentStatus.PUBLISHED, {
          related_post_id: drafted,
        })
        await createTaggedPost(DocumentStatus.DRAFT, {
          related_post_id: lonely,
        })

        return { base, lonely, toBase, toDrafted }
      }

      it("lists the tags with a published post, each once, with their count and pages", async () => {
        const [soup, stew, drafted, deleted] = await createOrderedTags([
          "Soup",
          "Stew",
          "Drafted",
          "Deleted",
          "Empty",
        ])
        await createTaggedPost(DocumentStatus.PUBLISHED, { tags: [soup, stew] })
        await createTaggedPost(DocumentStatus.PUBLISHED, { tags: [soup] })
        await createTaggedPost(DocumentStatus.DRAFT, { tags: [drafted] })
        const removed = await createTaggedPost(DocumentStatus.PUBLISHED, {
          tags: [deleted],
        })
        await content.softDeleteTestPosts([removed])

        const first = await fetchStoreRoute(
          "/store/cms/post_tag?posts[id][$exists]=true&limit=1"
        )
        const second = await fetchStoreRoute(
          "/store/cms/post_tag?posts[id][$exists]=true&limit=1&offset=1"
        )

        expect(first.data).toMatchObject({ count: 2, limit: 1, offset: 0 })
        expect(
          first.data.documents.map(({ id }: { id: string }) => id)
        ).toEqual([soup])
        expect(second.data).toMatchObject({ count: 2, offset: 1 })
        expect(
          second.data.documents.map(({ id }: { id: string }) => id)
        ).toEqual([stew])
      })

      it("lists the tags whose published post matches the target's filter", async () => {
        const [quick, slow] = await createOrderedTags(["Quick", "Slow"])
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          featured: true,
          tags: [quick],
        })
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          featured: false,
          tags: [slow],
        })
        await createTaggedPost(DocumentStatus.DRAFT, {
          featured: true,
          tags: [slow],
        })

        expect(await listTagIds("posts[featured]=true")).toEqual([quick])
        expect(await listTagIds("posts[featured]=false")).toEqual([slow])
      })

      it("lists the tags that match any relation's object of $or", async () => {
        const [quick, reviewed, none] = await createOrderedTags([
          "Quick",
          "Reviewed",
          "None",
        ])
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          featured: true,
          tags: [quick],
        })
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          status: "reviewed",
          tags: [reviewed],
        })
        await createTaggedPost(DocumentStatus.DRAFT, {
          featured: true,
          tags: [none],
        })

        expect(
          await listTagIds(
            "$or[0][posts][featured]=true&$or[1][posts][status]=reviewed"
          )
        ).toEqual([quick, reviewed])
      })

      it("lists the tags that match the $or inside a relation's object", async () => {
        const [quick, reviewed] = await createOrderedTags([
          "Quick",
          "Reviewed",
          "None",
        ])
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          featured: true,
          tags: [quick],
        })
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          status: "reviewed",
          tags: [reviewed],
        })

        expect(
          await listTagIds(
            "posts[$or][0][featured]=true&posts[$or][1][status]=reviewed"
          )
        ).toEqual([quick, reviewed])
      })

      it("lists the tags whose published post has its publication date in a range, through a date's operators", async () => {
        const [october, november] = await createOrderedTags([
          "October",
          "November",
        ])
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          published_on: new Date("2026-10-10T18:00:00.000Z"),
          tags: [october],
        })
        await createTaggedPost(DocumentStatus.PUBLISHED, {
          published_on: new Date("2026-11-10T18:00:00.000Z"),
          tags: [november],
        })

        expect(
          await listTagIds(
            "posts[published_on][$gte]=2026-10-01&posts[published_on][$lt]=2026-11-01"
          )
        ).toEqual([october])
      })

      it("lists the posts with every tag of $and, and with any tag of a list", async () => {
        const [first, second] = await createOrderedTags(["First", "Second"])
        const both = await createTaggedPost(DocumentStatus.PUBLISHED, {
          tags: [first, second],
        })
        const onlyFirst = await createTaggedPost(DocumentStatus.PUBLISHED, {
          tags: [first],
        })
        const onlySecond = await createTaggedPost(DocumentStatus.PUBLISHED, {
          tags: [second],
        })

        expect(
          await listSortedPostIds(
            `$and[0][tag_ids]=${first}&$and[1][tag_ids]=${second}`
          )
        ).toEqual([both])
        expect(
          await listSortedPostIds(`tag_ids[]=${first}&tag_ids[]=${second}`)
        ).toEqual([both, onlyFirst, onlySecond].sort())
      })

      it("applies both a key of ids and the relation's object", async () => {
        const [published] = await createOrderedTags(["Published"])
        const [drafted] = await content.createTestPostTags([
          { name: "Drafted", mostra_status: DocumentStatus.DRAFT },
        ])
        const withPublished = await createTaggedPost(DocumentStatus.PUBLISHED, {
          tags: [published],
        })
        await createTaggedPost(DocumentStatus.PUBLISHED, { tags: [drafted.id] })

        expect(
          await listSortedPostIds(
            `tag_ids[]=${published}&tag_ids[]=${drafted.id}&tags[id][$exists]=true`
          )
        ).toEqual([withPublished])
        expect(
          await listSortedPostIds(
            `tag_ids[]=${published}&tag_ids[]=${drafted.id}`
          )
        ).toHaveLength(2)
      })

      it("lists the posts whose published belongsTo target matches its object", async () => {
        const { toBase } = await createRelatedPosts()

        expect(await listSortedPostIds("related_post[featured]=true")).toEqual([
          toBase,
        ])
        expect(
          await listSortedPostIds("related_post[id][$exists]=true")
        ).toEqual([toBase])
        expect(
          await listSortedPostIds("related_post[published_on][$gte]=2026-10-01")
        ).toEqual([toBase])
      })

      it("lists the posts that a published post points at, through a hasMany", async () => {
        const { base } = await createRelatedPosts()

        expect(await listSortedPostIds("related_by[id][$exists]=true")).toEqual(
          [base]
        )
      })

      it("lists a tag at the next read once its post is published", async () => {
        const [tag] = await createOrderedTags(["Soup"])
        const created = (
          await api.post(
            "/admin/cms/collections/post/documents",
            { title: "Bean stew", notes: "Simmer", tag_ids: [tag] },
            admin
          )
        ).data
        const before = await listTagIds("posts[id][$exists]=true")

        await api.post(
          `/admin/cms/collections/post/documents/${created.document.id}/publish`,
          { mostra_base_version: created.latest_version.version },
          admin
        )

        expect(before).toEqual([])
        expect(await listTagIds("posts[id][$exists]=true")).toEqual([tag])
      })

      it("drops an unknown key inside a relation's object", async () => {
        const [tag] = await createOrderedTags(["Soup"])
        await createTaggedPost(DocumentStatus.PUBLISHED, { tags: [tag] })

        expect(await listTagIds("posts[foo]=1&posts[featured]=false")).toEqual([
          tag,
        ])
      })

      it("never matches a draft or deleted post, whatever status or deletion its object asks for", async () => {
        const [published, drafted, deleted] = await createOrderedTags([
          "Published",
          "Drafted",
          "Deleted",
        ])
        await createTaggedPost(DocumentStatus.PUBLISHED, { tags: [published] })
        await createTaggedPost(DocumentStatus.DRAFT, { tags: [drafted] })
        const removed = await createTaggedPost(DocumentStatus.PUBLISHED, {
          tags: [deleted],
        })
        await content.softDeleteTestPosts([removed])

        expect(await listTagIds("posts[mostra_status]=draft")).toEqual([
          published,
        ])
        expect(await listTagIds("$or[0][posts][mostra_status]=draft")).toEqual([
          published,
        ])
        expect(await listTagIds("posts[deleted_at][$exists]=true")).toEqual([
          published,
        ])
      })

      it.each([
        ["$exists false", "/store/cms/post_tag?posts[id][$exists]=false"],
        ["$exists without a value", "/store/cms/post_tag?posts[id][$exists]="],
        [
          "id with another operator",
          "/store/cms/post_tag?posts[id][$eq]=tpost_1",
        ],
        [
          "a malformed date in a relation's object",
          "/store/cms/post_tag?posts[published_on][$gte]=yesterday",
        ],
        [
          "a relation that is no relation",
          "/store/cms/post_tag?articles[id][$exists]=true",
        ],
      ])("answers 400 to %s", async (_label, url) => {
        expect((await fetchStoreRoute(url)).status).toBe(400)
      })
    })

    describe("cached reads", () => {
      it("lists a post published after an empty list was read", async () => {
        const empty = await fetchStoreRoute("/store/cms/post")
        const post = await publishPost({ title: "Bean stew" })
        const list = await fetchStoreRoute("/store/cms/post")

        expect(empty.data.documents).toEqual([])
        expect(list.data.documents).toEqual([
          expect.objectContaining({ id: post.id }),
        ])
      })

      it("answers a tag's post published after the tag was read with none", async () => {
        const [tag] = await content.createTestPostTags([
          {
            name: "Soup",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date("2026-11-01T10:00:00.000Z"),
          },
        ])
        const created = (
          await api.post(
            "/admin/cms/collections/post/documents",
            { title: "Bean stew", notes: "Simmer", tag_ids: [tag.id] },
            admin
          )
        ).data
        const url = `/store/cms/post_tag/${tag.id}?fields=+posts.title`
        const before = await fetchStoreRoute(url)

        await api.post(
          `/admin/cms/collections/post/documents/${created.document.id}/publish`,
          { mostra_base_version: created.latest_version.version },
          admin
        )
        const after = await fetchStoreRoute(url)

        expect(before.data.document.posts).toEqual([])
        expect(
          after.data.document.posts.map(({ title }: { title: string }) => title)
        ).toEqual(["Bean stew"])
      })

      it("stops serving a post unpublished after it was read", async () => {
        const post = await publishPost({ title: "Bean stew" })
        const before = await fetchStoreRoute(`/store/cms/post/${post.id}`)

        await api.post(
          `/admin/cms/collections/post/documents/${post.id}/unpublish`,
          {},
          admin
        )

        expect(before.status).toBe(200)
        expect(
          (await fetchStoreRoute(`/store/cms/post/${post.id}`)).status
        ).toBe(404)
      })

      it("keeps the published answer while a draft waits, and answers the draft once published", async () => {
        const post = await publishPost({
          title: "Bean stew",
          sections: [
            { mostra_block_type: "card_grid", title: "Chop" },
            { mostra_block_type: "card_grid", title: "Cook" },
          ],
        })
        const url = `/store/cms/post/${post.id}`
        const before = await fetchStoreRoute(url)
        const [kept] = before.data.document.sections

        const draft = (
          await api.post(
            `/admin/cms/collections/post/documents/${post.id}`,
            {
              title: "Bean soup",
              sections: [
                { id: kept.id, mostra_block_type: "card_grid", title: "Chop" },
              ],
              mostra_base_version: post.version,
            },
            admin
          )
        ).data
        const waiting = await fetchStoreRoute(url)

        await api.post(
          `/admin/cms/collections/post/documents/${post.id}/publish`,
          { mostra_base_version: draft.latest_version.version },
          admin
        )
        const after = await fetchStoreRoute(url)

        expect(waiting.data).toEqual(before.data)
        expect(after.data.document.title).toBe("Bean soup")
        expect(after.data.document.sections).toEqual([
          {
            id: kept.id,
            mostra_block_type: "card_grid",
            title: "Chop",
            items: [],
          },
        ])
      })
    })

    describe("reads in a language", () => {
      /**
       * Publishes a post with a card grid holding a card, and an image with text.
       *
       * @returns The post's id and the ids of its blocks.
       */
      const publishPostWithBlocks = async () => {
        const post = await publishPost({
          title: "Bean stew",
          sections: [
            {
              mostra_block_type: "card_grid",
              title: "Chop",
              items: [{ mostra_block_type: "card", title: "Sharp" }],
            },
            { mostra_block_type: "image_text", body: HOT },
          ],
        })
        const read = await fetchStoreRoute(`/store/cms/post/${post.id}`)
        const [grid, imageText] = read.data.document.sections

        return {
          id: post.id,
          gridId: grid.id as string,
          cardId: grid.items[0].id as string,
          imageTextId: imageText.id as string,
        }
      }

      /**
       * Translates every field of a post published by `publishPostWithBlocks`.
       *
       * @param post - The post's id and the ids of its blocks.
       */
      const createPostTranslations = async (
        post: Awaited<ReturnType<typeof publishPostWithBlocks>>
      ) => {
        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Bohneneintopf" },
          },
          {
            id: post.gridId,
            reference: "test_card_grid",
            translations: { title: "Hacken" },
          },
          {
            id: post.cardId,
            reference: "test_card",
            translations: { title: "Scharf" },
          },
          {
            id: post.imageTextId,
            reference: "test_image_text",
            translations: { body: JSON.stringify(buildRichText("Heiss")) },
          },
        ])
      }

      /**
       * Reads a store route with the locale in the header Medusa reads.
       *
       * @param url - The route.
       * @param locale - The locale.
       * @returns The response.
       */
      const fetchWithLocaleHeader = (url: string, locale: string) =>
        fetchStoreRoute(url, {
          headers: { ...store.headers, "x-medusa-locale": locale },
        })

      it("answers a post, its block and a nested block in the locale asked, by id and by slug", async () => {
        const post = await publishPostWithBlocks()

        await createPostTranslations(post)
        const byId = await fetchStoreRoute(
          `/store/cms/post/${post.id}?locale=de-DE`
        )
        const bySlug = await fetchStoreRoute(
          "/store/cms/post/slug/bean-stew?locale=de-DE"
        )

        expect(byId.status).toBe(200)
        expect(byId.data.document).toEqual(
          expect.objectContaining({
            id: post.id,
            title: "Bohneneintopf",
            slug: "bean-stew",
            sections: [
              {
                id: post.gridId,
                mostra_block_type: "card_grid",
                title: "Hacken",
                items: [
                  {
                    id: post.cardId,
                    mostra_block_type: "card",
                    title: "Scharf",
                    block_type: null,
                  },
                ],
              },
              {
                id: post.imageTextId,
                mostra_block_type: "image_text",
                body: buildRichText("Heiss"),
                image: null,
              },
            ],
          })
        )
        expect(bySlug.data).toEqual(byId.data)
      })

      it("answers a list and a related document in the locale asked", async () => {
        const [tag] = await content.createTestPostTags([
          {
            name: "Soup",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date("2026-11-01T10:00:00.000Z"),
          },
        ])
        const post = await publishPost({
          title: "Bean stew",
          tag_ids: [tag.id],
        })

        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Bohneneintopf" },
          },
          {
            id: tag.id,
            reference: "test_post_tag",
            translations: { name: "Suppe" },
          },
        ])
        const list = await fetchStoreRoute("/store/cms/post?locale=de-DE")
        const withTags = await fetchStoreRoute(
          "/store/cms/post?fields=title,tags.name&locale=de-DE"
        )

        expect(list.status).toBe(200)
        expect(list.data.documents).toEqual([
          expect.objectContaining({ id: post.id, title: "Bohneneintopf" }),
        ])
        expect(withTags.data.documents).toEqual([
          {
            id: post.id,
            title: "Bohneneintopf",
            tags: [expect.objectContaining({ id: tag.id, name: "Suppe" })],
          },
        ])
      })

      it("reads the locale from x-medusa-locale as from the query", async () => {
        const post = await publishPostWithBlocks()

        await createPostTranslations(post)
        const fromHeader = await fetchWithLocaleHeader(
          `/store/cms/post/${post.id}`,
          "de-DE"
        )
        const fromQuery = await fetchStoreRoute(
          `/store/cms/post/${post.id}?locale=de-DE`
        )

        expect(fromHeader.status).toBe(200)
        expect(fromHeader.data.document.title).toBe("Bohneneintopf")
        expect(fromHeader.data).toEqual(fromQuery.data)
      })

      it("answers the base values for a locale nobody translated and for an empty translation", async () => {
        const post = await publishPostWithBlocks()

        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "" },
          },
          {
            id: post.gridId,
            reference: "test_card_grid",
            translations: { title: "Hacken" },
          },
        ])
        const base = await fetchStoreRoute(`/store/cms/post/${post.id}`)
        const german = await fetchStoreRoute(
          `/store/cms/post/${post.id}?locale=de-DE`
        )
        const french = await fetchStoreRoute(
          `/store/cms/post/${post.id}?locale=fr-FR`
        )

        expect(german.data.document.title).toBe("Bean stew")
        expect(german.data.document.sections[0].title).toBe("Hacken")
        expect(french.status).toBe(200)
        expect(french.data).toEqual(base.data)
      })

      it("answers a rich text translation that is no document as paragraphs of plain text", async () => {
        const post = await publishPostWithBlocks()

        await createGermanTranslations(getContainer(), [
          {
            id: post.imageTextId,
            reference: "test_image_text",
            translations: { body: "Heiss\nund scharf" },
          },
        ])
        const read = await fetchStoreRoute(
          `/store/cms/post/${post.id}?locale=de-DE`
        )
        const paragraphs = read.data.document.sections[1].body.root.children

        expect(read.status).toBe(200)
        expect(
          paragraphs.map(
            ({ children }: { children: { text: string }[] }) => children[0].text
          )
        ).toEqual(["Heiss", "und scharf"])
      })

      it("keeps the cached reads of each language apart", async () => {
        const post = await publishPostWithBlocks()

        await createPostTranslations(post)
        const url = `/store/cms/post/${post.id}`
        const firstBase = await fetchStoreRoute(url)
        const german = await fetchStoreRoute(`${url}?locale=de-DE`)
        const secondBase = await fetchStoreRoute(url)
        const secondGerman = await fetchStoreRoute(`${url}?locale=de-DE`)

        expect(firstBase.data.document.title).toBe("Bean stew")
        expect(german.data.document.title).toBe("Bohneneintopf")
        expect(secondBase.data).toEqual(firstBase.data)
        expect(secondGerman.data).toEqual(german.data)
      })

      it("answers a translation updated outside the plugin after a cached read in the locale", async () => {
        const post = await publishPost({ title: "Bean stew" })
        const [translation] = await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Bohneneintopf" },
          },
        ])
        const url = `/store/cms/post/${post.id}?locale=de-DE`
        const before = await fetchStoreRoute(url)

        await batchTranslationsWorkflow(getContainer()).run({
          input: {
            create: [],
            update: [
              { id: translation.id, translations: { title: "Bohnensuppe" } },
            ],
            delete: [],
          },
        })
        const after = await fetchStoreRoute(url)
        const list = await fetchStoreRoute("/store/cms/post?locale=de-DE")

        expect(before.data.document.title).toBe("Bohneneintopf")
        expect(after.data.document.title).toBe("Bohnensuppe")
        expect(list.data.documents[0].title).toBe("Bohnensuppe")
      })
    })
  },
})
