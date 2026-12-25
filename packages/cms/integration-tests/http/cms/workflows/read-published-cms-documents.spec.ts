import type { ICachingModuleService } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
  TRANSLATION_LIST_CACHE_TAG,
} from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import type { Knex } from "knex"
import { formatCollectionCacheTag } from "../../../../src/lib/cache/format-collection-cache-tag"
import { CMS_MODULE } from "../../../../src/modules/cms"
import type CmsModuleService from "../../../../src/modules/cms/service"
import { getPublishedCmsDocumentWorkflow } from "../../../../src/workflows/cms/workflows/get-published-cms-document"
import { listPublishedCmsDocumentsWorkflow } from "../../../../src/workflows/cms/workflows/list-published-cms-documents"
import { TEST_CONTENT_MODULE } from "../../../modules/test-content"
import type TestContentModuleService from "../../../modules/test-content/service"
import { createGermanTranslations } from "../../../utils/translations"
import { DocumentStatus } from "../../../../src/lib"

jest.setTimeout(60 * 1000)

/**
 * `get-published-cms-document` and `list-published-cms-documents`: the store's shape, a draft not
 * found, the list's filters, a second read served from the cache and `cache: false` reading past it, a read
 * in a `locale` in any spelling, and the collection's cache tag being the one Medusa computes for its documents.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    let content: TestContentModuleService
    let caching: ICachingModuleService

    beforeEach(async () => {
      content =
        getContainer().resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
      caching = getContainer().resolve<ICachingModuleService>(Modules.CACHING)

      // The database is emptied between tests without events, so the cache is cleared by hand.
      await caching.clear({
        tags: [
          formatCollectionCacheTag({ key: "TestPost" }),
          TRANSLATION_LIST_CACHE_TAG,
        ],
      })
    })

    /**
     * Creates a published post.
     *
     * @param title - Its title.
     * @returns The post.
     */
    const publishPost = async (title: string) => {
      const [post] = await content.createTestPosts([
        {
          title,
          slug: title.toLowerCase().replace(/ /g, "-"),
          notes: "Simmer",
          mostra_status: DocumentStatus.PUBLISHED,
          mostra_published_at: new Date(),
        },
      ])

      return post
    }

    /**
     * Renames a post in the database, past the module and its events, so only a read of the
     * database sees it.
     *
     * @param id - The post's id.
     * @param title - Its new title.
     */
    const renameInDatabase = async (id: string, title: string) => {
      await getContainer()
        .resolve<Knex>(ContainerRegistrationKeys.PG_CONNECTION)("test_post")
        .where({ id })
        .update({ title })
    }

    describe("getPublishedCmsDocumentWorkflow", () => {
      it("answers the store's document by id and by slug", async () => {
        const post = await publishPost("Bean stew")
        const run = getPublishedCmsDocumentWorkflow(getContainer()).run

        const byId = await run({
          input: { collection: "post", id: post.id },
        })
        const bySlug = await run({
          input: { collection: "post", slug: "bean-stew" },
        })

        expect(byId.result.document).toMatchObject({
          id: post.id,
          title: "Bean stew",
          sections: [],
        })
        expect(byId.result.document).toMatchObject({
          mostra_status: DocumentStatus.PUBLISHED,
        })
        expect(byId.result.document).not.toHaveProperty("mostra_created_by")
        expect(bySlug.result).toEqual(byId.result)
      })

      it("finds no draft", async () => {
        const [draft] = await content.createTestPosts([
          { title: "Draft", notes: "Simmer" },
        ])

        await expect(
          getPublishedCmsDocumentWorkflow(getContainer()).run({
            input: { collection: "post", id: draft.id },
          })
        ).rejects.toMatchObject({ type: "not_found" })
      })

      it("serves a second read from the cache, and reads past it with cache false", async () => {
        const post = await publishPost("Bean stew")
        const input = { collection: "post", id: post.id }

        await getPublishedCmsDocumentWorkflow(getContainer()).run({ input })
        await renameInDatabase(post.id, "Bean soup")
        const cached = await getPublishedCmsDocumentWorkflow(
          getContainer()
        ).run({ input })
        const fresh = await getPublishedCmsDocumentWorkflow(getContainer()).run(
          { input: { ...input, cache: false } }
        )

        expect(cached.result.document.title).toBe("Bean stew")
        expect(fresh.result.document.title).toBe("Bean soup")
      })
    })

    describe("listPublishedCmsDocumentsWorkflow", () => {
      it("answers a page of published posts without their areas, with the count", async () => {
        const post = await publishPost("Bean stew")
        await content.createTestPosts([{ title: "Draft", notes: "Simmer" }])

        const { result } = await listPublishedCmsDocumentsWorkflow(
          getContainer()
        ).run({ input: { collection: "post", limit: 20, offset: 0 } })

        expect(result.count).toBe(1)
        expect(result.documents).toEqual([
          expect.objectContaining({ id: post.id, title: "Bean stew" }),
        ])
        expect(result.documents[0]).not.toHaveProperty("sections")
      })

      it("serves a second read from the cache, and reads past it with cache false", async () => {
        const post = await publishPost("Bean stew")
        const input = { collection: "post", limit: 20, offset: 0 }

        await listPublishedCmsDocumentsWorkflow(getContainer()).run({ input })
        await renameInDatabase(post.id, "Bean soup")
        const cached = await listPublishedCmsDocumentsWorkflow(
          getContainer()
        ).run({ input })
        const fresh = await listPublishedCmsDocumentsWorkflow(
          getContainer()
        ).run({ input: { ...input, cache: false } })

        expect(cached.result.documents[0].title).toBe("Bean stew")
        expect(fresh.result.documents[0].title).toBe("Bean soup")
      })
    })

    describe("listPublishedCmsDocumentsWorkflow's filters", () => {
      it("takes the store's values in filters, one value or a list, and an operator of its own", async () => {
        const [soup, stew] = await content.createTestPostTags([
          { name: "Soup" },
          { name: "Stew" },
        ])
        await content.createTestPosts(
          [
            { title: "Bean soup", tags: [soup.id], status: "reviewed" },
            {
              title: "Beef stew",
              keywords: ["slow"],
              status: DocumentStatus.DRAFT,
            },
            { title: "Lentil stew", tags: [stew.id] },
          ].map((post, index) => ({
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date(Date.UTC(2026, 10, index + 1)),
            ...post,
          }))
        )

        /**
         * Lists the titles of the published posts the filters match.
         *
         * @param filters - The workflow's filters.
         * @returns The titles, the newest published first.
         */
        const listTitles = async (filters: Record<string, unknown>) =>
          (
            await listPublishedCmsDocumentsWorkflow(getContainer()).run({
              input: { collection: "post", limit: 20, offset: 0, filters },
            })
          ).result.documents.map(({ title }) => title)

        expect(await listTitles({ tag_ids: soup.id })).toEqual(["Bean soup"])
        expect(await listTitles({ keywords: ["slow"] })).toEqual(["Beef stew"])
        expect(await listTitles({ status: { $in: ["draft"] } })).toEqual([
          "Beef stew",
        ])
        expect(await listTitles({ tag_ids: [soup.id, stew.id] })).toEqual([
          "Lentil stew",
          "Bean soup",
        ])
      })

      it("takes $or and a relation's object, whose related documents stay published whatever it asks", async () => {
        const [published, drafted] = await content.createTestPostTags([
          { name: "Soup", mostra_status: DocumentStatus.PUBLISHED },
          { name: "Stew", mostra_status: DocumentStatus.DRAFT },
        ])
        await content.createTestPosts(
          [
            { title: "Bean soup", tags: [published.id] },
            { title: "Beef stew", tags: [drafted.id] },
            { title: "Lentil salad", status: "reviewed" },
          ].map((post, index) => ({
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date(Date.UTC(2026, 10, index + 1)),
            ...post,
          }))
        )

        /**
         * Lists the titles of the published posts the filters match.
         *
         * @param filters - The workflow's filters.
         * @returns The titles, the newest published first.
         */
        const listTitles = async (filters: Record<string, unknown>) =>
          (
            await listPublishedCmsDocumentsWorkflow(getContainer()).run({
              input: { collection: "post", limit: 20, offset: 0, filters },
            })
          ).result.documents.map(({ title }) => title)

        expect(
          await listTitles({
            tags: {
              id: { $exists: true },
              mostra_status: DocumentStatus.DRAFT,
            },
          })
        ).toEqual(["Bean soup"])
        expect(
          await listTitles({
            $or: [{ status: "reviewed" }, { tags: { id: { $exists: true } } }],
          })
        ).toEqual(["Lentil salad", "Bean soup"])
      })
    })

    describe("a read in a locale", () => {
      /**
       * Publishes a post and writes its German title through Medusa's workflow.
       *
       * @returns The post.
       */
      const publishTranslatedPost = async () => {
        const post = await publishPost("Bean stew")

        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Bohneneintopf" },
          },
        ])

        return post
      }

      it.each([
        ["de-DE", "Bohneneintopf"],
        ["de-de", "Bohneneintopf"],
        [undefined, "Bean stew"],
      ])(
        "answers a document read with locale %s in its language",
        async (locale, title) => {
          const post = await publishTranslatedPost()

          const { result } = await getPublishedCmsDocumentWorkflow(
            getContainer()
          ).run({ input: { collection: "post", id: post.id, locale } })

          expect(result.document.title).toBe(title)
        }
      )

      it.each([
        ["de-DE", "Bohneneintopf"],
        ["DE-de", "Bohneneintopf"],
        [undefined, "Bean stew"],
      ])(
        "answers a page read with locale %s in its language",
        async (locale, title) => {
          await publishTranslatedPost()

          const { result } = await listPublishedCmsDocumentsWorkflow(
            getContainer()
          ).run({
            input: { collection: "post", limit: 20, offset: 0, locale },
          })

          expect(result.documents.map((document) => document.title)).toEqual([
            title,
          ])
        }
      )
    })

    describe("the collection's cache tag", () => {
      it("is the list tag Medusa computes for the collection's documents", async () => {
        const post = await publishPost("Bean stew")
        const cmsService = getContainer().resolve<CmsModuleService>(CMS_MODULE)
        const { collection } = await cmsService.getCollection("post")

        const tags = await caching.computeTags(
          { id: post.id },
          { operation: "updated" }
        )

        expect(tags).toContain(formatCollectionCacheTag(collection))
      })
    })
  },
})
