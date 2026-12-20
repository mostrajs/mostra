import type { ICachingModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import type { Knex } from "knex"
import { buildCollectionCacheTag } from "../../../../src/lib/cache/build-collection-cache-tag"
import { CMS_MODULE } from "../../../../src/modules/cms"
import type CmsModuleService from "../../../../src/modules/cms/service"
import { getPublishedCmsDocumentWorkflow } from "../../../../src/workflows/cms/workflows/get-published-cms-document"
import { listPublishedCmsDocumentsWorkflow } from "../../../../src/workflows/cms/workflows/list-published-cms-documents"
import { TEST_CONTENT_MODULE } from "../../../modules/test-content"
import type TestContentModuleService from "../../../modules/test-content/service"

jest.setTimeout(60 * 1000)

/**
 * `get-published-cms-document` and `list-published-cms-documents`: the store's shape, a draft not
 * found, the list's filters, a second read served from the cache and `cache: false` reading past it, and the collection's
 * cache tag being the one Medusa computes for its documents.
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
        tags: [buildCollectionCacheTag({ key: "TestRecipe" })],
      })
    })

    /**
     * Creates a published recipe.
     *
     * @param title - Its title.
     * @returns The recipe.
     */
    const publishRecipe = async (title: string) => {
      const [recipe] = await content.createTestRecipes([
        {
          title,
          slug: title.toLowerCase().replace(/ /g, "-"),
          notes: "Simmer",
          mostra_status: "published",
          mostra_published_at: new Date(),
        },
      ])

      return recipe
    }

    /**
     * Renames a recipe in the database, past the module and its events, so only a read of the
     * database sees it.
     *
     * @param id - The recipe's id.
     * @param title - Its new title.
     */
    const renameInDatabase = async (id: string, title: string) => {
      await getContainer()
        .resolve<Knex>(ContainerRegistrationKeys.PG_CONNECTION)("test_recipe")
        .where({ id })
        .update({ title })
    }

    describe("getPublishedCmsDocumentWorkflow", () => {
      it("answers the store's document by id and by slug", async () => {
        const recipe = await publishRecipe("Bean stew")
        const run = getPublishedCmsDocumentWorkflow(getContainer()).run

        const byId = await run({
          input: { collection: "recipe", id: recipe.id },
        })
        const bySlug = await run({
          input: { collection: "recipe", slug: "bean-stew" },
        })

        expect(byId.result.document).toMatchObject({
          id: recipe.id,
          title: "Bean stew",
          sections: [],
        })
        expect(byId.result.document).toMatchObject({
          mostra_status: "published",
        })
        expect(byId.result.document).not.toHaveProperty("mostra_created_by")
        expect(bySlug.result).toEqual(byId.result)
      })

      it("finds no draft", async () => {
        const [draft] = await content.createTestRecipes([
          { title: "Draft", notes: "Simmer" },
        ])

        await expect(
          getPublishedCmsDocumentWorkflow(getContainer()).run({
            input: { collection: "recipe", id: draft.id },
          })
        ).rejects.toMatchObject({ type: "not_found" })
      })

      it("serves a second read from the cache, and reads past it with cache false", async () => {
        const recipe = await publishRecipe("Bean stew")
        const input = { collection: "recipe", id: recipe.id }

        await getPublishedCmsDocumentWorkflow(getContainer()).run({ input })
        await renameInDatabase(recipe.id, "Bean soup")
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
      it("answers a page of published recipes without their areas, with the count", async () => {
        const recipe = await publishRecipe("Bean stew")
        await content.createTestRecipes([{ title: "Draft", notes: "Simmer" }])

        const { result } = await listPublishedCmsDocumentsWorkflow(
          getContainer()
        ).run({ input: { collection: "recipe", limit: 20, offset: 0 } })

        expect(result.count).toBe(1)
        expect(result.documents).toEqual([
          expect.objectContaining({ id: recipe.id, title: "Bean stew" }),
        ])
        expect(result.documents[0]).not.toHaveProperty("sections")
      })

      it("serves a second read from the cache, and reads past it with cache false", async () => {
        const recipe = await publishRecipe("Bean stew")
        const input = { collection: "recipe", limit: 20, offset: 0 }

        await listPublishedCmsDocumentsWorkflow(getContainer()).run({ input })
        await renameInDatabase(recipe.id, "Bean soup")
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
        const [soup, stew] = await content.createTestTags([
          { name: "Soup" },
          { name: "Stew" },
        ])
        await content.createTestRecipes(
          [
            { title: "Bean soup", tags: [soup.id], status: "tested" },
            { title: "Beef stew", labels: ["slow"], status: "draft" },
            { title: "Lentil stew", tags: [stew.id] },
          ].map((recipe, index) => ({
            notes: "Simmer",
            mostra_status: "published" as const,
            mostra_published_at: new Date(Date.UTC(2026, 10, index + 1)),
            ...recipe,
          }))
        )

        /**
         * Lists the titles of the published recipes the filters match.
         *
         * @param filters - The workflow's filters.
         * @returns The titles, the newest published first.
         */
        const listTitles = async (filters: Record<string, unknown>) =>
          (
            await listPublishedCmsDocumentsWorkflow(getContainer()).run({
              input: { collection: "recipe", limit: 20, offset: 0, filters },
            })
          ).result.documents.map(({ title }) => title)

        expect(await listTitles({ tag_ids: soup.id })).toEqual(["Bean soup"])
        expect(await listTitles({ labels: ["slow"] })).toEqual(["Beef stew"])
        expect(await listTitles({ status: { $in: ["draft"] } })).toEqual([
          "Beef stew",
        ])
        expect(await listTitles({ tag_ids: [soup.id, stew.id] })).toEqual([
          "Lentil stew",
          "Bean soup",
        ])
      })

      it("takes $or and a relation's object, whose related documents stay published whatever it asks", async () => {
        const [published, drafted] = await content.createTestTags([
          { name: "Soup", mostra_status: "published" as const },
          { name: "Stew", mostra_status: "draft" as const },
        ])
        await content.createTestRecipes(
          [
            { title: "Bean soup", tags: [published.id] },
            { title: "Beef stew", tags: [drafted.id] },
            { title: "Lentil salad", status: "tested" },
          ].map((recipe, index) => ({
            notes: "Simmer",
            mostra_status: "published" as const,
            mostra_published_at: new Date(Date.UTC(2026, 10, index + 1)),
            ...recipe,
          }))
        )

        /**
         * Lists the titles of the published recipes the filters match.
         *
         * @param filters - The workflow's filters.
         * @returns The titles, the newest published first.
         */
        const listTitles = async (filters: Record<string, unknown>) =>
          (
            await listPublishedCmsDocumentsWorkflow(getContainer()).run({
              input: { collection: "recipe", limit: 20, offset: 0, filters },
            })
          ).result.documents.map(({ title }) => title)

        expect(
          await listTitles({
            tags: { id: { $exists: true }, mostra_status: "draft" },
          })
        ).toEqual(["Bean soup"])
        expect(
          await listTitles({
            $or: [{ status: "tested" }, { tags: { id: { $exists: true } } }],
          })
        ).toEqual(["Lentil salad", "Bean soup"])
      })
    })

    describe("the collection's cache tag", () => {
      it("is the list tag Medusa computes for the collection's documents", async () => {
        const recipe = await publishRecipe("Bean stew")
        const cms = getContainer().resolve<CmsModuleService>(CMS_MODULE)
        const { collection } = await cms.getCollection("recipe")

        const tags = await caching.computeTags(
          { id: recipe.id },
          { operation: "updated" }
        )

        expect(tags).toContain(buildCollectionCacheTag(collection))
      })
    })
  },
})
