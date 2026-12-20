import type {
  ICachingModuleService,
  IFileModuleService,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { buildCollectionCacheTag } from "../../../src/lib/cache/build-collection-cache-tag"
import { TEST_CONTENT_MODULE } from "../../modules/test-content"
import type TestContentModuleService from "../../modules/test-content/service"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { createStoreHeaders } from "../../utils/store"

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

/** A callout's body. */
const HOT = buildRichText("Hot")

type Headers = { headers: Record<string, string> }

/**
 * `GET /store/cms/:collection`, `/:collection/:id` and `/:collection/slug/:slug`: published recipes in
 * the store's shape, by id, by slug and in a list, with their blocks, a block's area, an image and rich text;
 * a draft, an unpublished and a deleted recipe never served; paging and its limits; the relation paths a
 * host adds to `req.allowed`, which the test plugin `integration-tests/plugins/test-host` adds; the filters of each
 * kind of field, one value or a list, with their count and pages; the query keys the
 * routes refuse; the publishable key; and the cached reads answering every write at once, a draft of a
 * published recipe left out until it is published. `store: false` and a collection without a slug field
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
            buildCollectionCacheTag({ key: "TestRecipe" }),
            buildCollectionCacheTag({ key: "TestTag" }),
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
     * Creates a recipe through the Admin and publishes it.
     *
     * @param document - The recipe's columns and areas.
     * @returns Its id and its latest version's number.
     */
    const publishRecipe = async (document: Record<string, unknown>) => {
      const created = (
        await api.post(
          "/admin/cms/collections/recipe/documents",
          { notes: "Simmer", ...document },
          admin
        )
      ).data
      const published = (
        await api.post(
          `/admin/cms/collections/recipe/documents/${created.document.id}/publish`,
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
        const recipe = await publishRecipe({
          title: "Bean stew",
          status: "draft",
          sections: [
            {
              mostra_block_type: "step",
              heading: "Chop",
              tips: [
                { mostra_block_type: "tip", text: "Sharp", block_type: "hint" },
              ],
            },
          ],
        })

        const { status, data } = await fetchStoreRoute(
          `/store/cms/recipe/${recipe.id}`
        )

        expect(status).toBe(200)
        expect(data.document.status).toBe("draft")
        expect(data.document.sections[0].tips).toEqual([
          {
            id: expect.stringMatching(/^ttip_/),
            mostra_block_type: "tip",
            text: "Sharp",
            block_type: "hint",
          },
        ])
      })

      it("serves a published recipe in the store's shape by id, by slug and in a list", async () => {
        const image = await getContainer()
          .resolve<IFileModuleService>(Modules.FILE)
          .createFiles({
            filename: "callout.png",
            mimeType: "image/png",
            content: Buffer.from("png bytes").toString("base64"),
            access: "public",
          })
        createdKeys.push(image.id)
        const recipe = await publishRecipe({
          title: "Bean stew",
          summary: HOT,
          sections: [
            {
              mostra_block_type: "step",
              heading: "Chop",
              tips: [{ mostra_block_type: "tip", text: "Sharp" }],
            },
            { mostra_block_type: "callout", body: HOT, image: image.id },
          ],
        })

        const byId = await fetchStoreRoute(`/store/cms/recipe/${recipe.id}`)
        const bySlug = await fetchStoreRoute("/store/cms/recipe/slug/bean-stew")
        const list = await fetchStoreRoute("/store/cms/recipe")

        expect(byId.status).toBe(200)
        expect(byId.data.document).toEqual(
          expect.objectContaining({
            id: recipe.id,
            title: "Bean stew",
            slug: "bean-stew",
            summary: HOT,
            mostra_published_at: expect.any(String),
            updated_at: expect.any(String),
            sections: [
              {
                id: expect.stringMatching(/^tstep_/),
                mostra_block_type: "step",
                heading: "Chop",
                tips: [
                  {
                    id: expect.stringMatching(/^ttip_/),
                    mostra_block_type: "tip",
                    text: "Sharp",
                    block_type: null,
                  },
                ],
              },
              {
                id: expect.stringMatching(/^tcall_/),
                mostra_block_type: "callout",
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
            expect.objectContaining({ id: recipe.id, title: "Bean stew" }),
          ],
          count: 1,
          limit: 20,
          offset: 0,
        })
        expect(list.data.documents[0]).not.toHaveProperty("sections")
      })

      it("answers the authorship only when fields name it", async () => {
        const recipe = await publishRecipe({ title: "Bean stew" })

        const byDefault = await fetchStoreRoute(
          `/store/cms/recipe/${recipe.id}`
        )
        const named = await fetchStoreRoute(
          `/store/cms/recipe/${recipe.id}?fields=+mostra_created_by,+mostra_updated_by`
        )

        expect(byDefault.data.document).not.toHaveProperty("mostra_created_by")
        expect(named.data.document).toMatchObject({
          mostra_created_by: expect.stringMatching(/^user_/),
          mostra_updated_by: expect.stringMatching(/^user_/),
        })
      })

      it("never serves a draft, an unpublished or a deleted recipe", async () => {
        const draft = (
          await api.post(
            "/admin/cms/collections/recipe/documents",
            { title: "Draft stew", notes: "Simmer" },
            admin
          )
        ).data.document
        const unpublished = await publishRecipe({ title: "Gone stew" })
        const deleted = await publishRecipe({ title: "Lost stew" })

        await api.post(
          `/admin/cms/collections/recipe/documents/${unpublished.id}/unpublish`,
          {},
          admin
        )
        await api.delete(
          `/admin/cms/collections/recipe/documents/${deleted.id}`,
          admin
        )

        for (const url of [
          `/store/cms/recipe/${draft.id}`,
          "/store/cms/recipe/slug/draft-stew",
          `/store/cms/recipe/${unpublished.id}`,
          `/store/cms/recipe/${deleted.id}`,
          "/store/cms/recipe/slug/lost-stew",
        ]) {
          expect((await fetchStoreRoute(url)).status).toBe(404)
        }
        expect(
          (await fetchStoreRoute("/store/cms/recipe")).data.documents
        ).toEqual([])
      })

      it("pages the newest published first, counting every published recipe", async () => {
        await content.createTestRecipes(
          [1, 2, 3].map((day) => ({
            title: `Soup ${day}`,
            notes: "Simmer",
            mostra_status: "published" as const,
            mostra_published_at: new Date(`2026-11-0${day}T10:00:00.000Z`),
          }))
        )
        await content.createTestRecipes([{ title: "Draft", notes: "Simmer" }])

        const page = await fetchStoreRoute("/store/cms/recipe?limit=2&offset=1")

        expect(page.data).toMatchObject({ count: 3, limit: 2, offset: 1 })
        expect(
          page.data.documents.map(({ title }: { title: string }) => title)
        ).toEqual(["Soup 2", "Soup 1"])
      })

      it.each([
        ["a limit over 100", "/store/cms/recipe?limit=101"],
        ["a key the list does not take", "/store/cms/recipe?nope=1"],
        ["a key a document does not take", "/store/cms/recipe/trec_1?limit=1"],
      ])("answers 400 to %s", async (_label, url) => {
        expect((await fetchStoreRoute(url)).status).toBe(400)
      })

      it("answers 400 without a publishable key", async () => {
        expect(
          (await fetchStoreRoute("/store/cms/recipe", { headers: {} })).status
        ).toBe(400)
      })

      it("answers 404 for an unknown collection", async () => {
        expect((await fetchStoreRoute("/store/cms/nope")).status).toBe(404)
      })
    })

    describe("fields and order", () => {
      /**
       * Publishes a recipe with two steps, the first holding a tip, and a callout.
       *
       * @param title - Its title.
       * @returns Its id.
       */
      const publishRecipeWithBlocks = async (title: string) =>
        (
          await publishRecipe({
            title,
            sections: [
              {
                mostra_block_type: "step",
                heading: "Chop",
                tips: [{ mostra_block_type: "tip", text: "Sharp" }],
              },
              { mostra_block_type: "callout", body: HOT },
              { mostra_block_type: "step", heading: "Cook" },
            ],
          })
        ).id

      it("answers only the columns selected, id always", async () => {
        const id = await publishRecipeWithBlocks("Bean stew")

        const answer = await fetchStoreRoute(
          `/store/cms/recipe/${id}?fields=title`
        )

        expect(answer.data.document).toEqual({ id, title: "Bean stew" })
      })

      it("answers a list with its areas when fields add them", async () => {
        const id = await publishRecipeWithBlocks("Bean stew")

        const list = await fetchStoreRoute(
          "/store/cms/recipe?fields=title,*sections"
        )

        expect(list.data.documents).toEqual([
          {
            id,
            title: "Bean stew",
            sections: [
              expect.objectContaining({
                mostra_block_type: "step",
                heading: "Chop",
              }),
              expect.objectContaining({
                mostra_block_type: "callout",
                body: HOT,
              }),
              expect.objectContaining({
                mostra_block_type: "step",
                heading: "Cook",
              }),
            ],
          },
        ])
      })

      it("answers only the block types and fields selected, through a block's areas", async () => {
        const id = await publishRecipeWithBlocks("Bean stew")

        const steps = await fetchStoreRoute(
          `/store/cms/recipe/${id}?fields=sections.step.heading`
        )
        const tips = await fetchStoreRoute(
          `/store/cms/recipe/${id}?fields=sections.step.tips.tip.text`
        )

        expect(steps.data.document).toEqual({
          id,
          sections: [
            {
              id: expect.any(String),
              mostra_block_type: "step",
              heading: "Chop",
            },
            {
              id: expect.any(String),
              mostra_block_type: "step",
              heading: "Cook",
            },
          ],
        })
        expect(tips.data.document.sections).toEqual([
          {
            id: expect.any(String),
            mostra_block_type: "step",
            tips: [
              {
                id: expect.any(String),
                mostra_block_type: "tip",
                text: "Sharp",
              },
            ],
          },
          { id: expect.any(String), mostra_block_type: "step", tips: [] },
        ])
      })

      it("never answers a hidden field, even when fields name it", async () => {
        const id = await publishRecipeWithBlocks("Bean stew")

        const document = await fetchStoreRoute(
          `/store/cms/recipe/${id}?fields=title,notes`
        )

        expect(document.data.document).toEqual({ id, title: "Bean stew" })
      })

      it("orders a list by a public column", async () => {
        await publishRecipe({ title: "Apple pie" })
        await publishRecipe({ title: "Bean stew" })

        const listTitles = async (order: string) =>
          (
            await fetchStoreRoute(
              `/store/cms/recipe?order=${order}&fields=title`
            )
          ).data.documents.map(({ title }: { title: string }) => title)

        expect(await listTitles("title")).toEqual(["Apple pie", "Bean stew"])
        expect(await listTitles("-title")).toEqual(["Bean stew", "Apple pie"])
      })

      it.each([
        ["an order on rich text", "/store/cms/recipe?order=summary"],
        ["an order on an area", "/store/cms/recipe?order=sections"],
        [
          "an area on a list of more than 50",
          "/store/cms/recipe?fields=*sections&limit=51",
        ],
      ])("answers 400 to %s", async (_label, url) => {
        expect((await fetchStoreRoute(url)).status).toBe(400)
      })

      it("answers 400 to a block path deeper than the relations limit", async () => {
        const id = await publishRecipeWithBlocks("Bean stew")

        const deep = await fetchStoreRoute(
          `/store/cms/recipe/${id}?fields=sections.step.tips.step.tips.tip.text`
        )

        expect(deep.status).toBe(400)
      })
    })

    describe("relation paths a host allows", () => {
      /**
       * Creates a recipe in a status, published on a day of November when it is published.
       *
       * @param title - Its title.
       * @param status - Its status.
       * @param recipe - Its other columns and its tags.
       * @returns Its id.
       */
      const createRecipe = async (
        title: string,
        status: "draft" | "published",
        recipe: Record<string, unknown> = {}
      ) => {
        const [created] = await content.createTestRecipes([
          {
            title,
            notes: "Simmer",
            mostra_status: status,
            mostra_published_at:
              status === "published"
                ? new Date("2026-11-01T10:00:00.000Z")
                : null,
            ...recipe,
          },
        ])

        return created.id
      }

      it("answers a tag's published recipes only, with the tags' count and pages as without fields", async () => {
        const [soup, stew] = await content.createTestTags([
          {
            name: "Soup",
            mostra_status: "published",
            mostra_published_at: new Date("2026-11-02T10:00:00.000Z"),
          },
          {
            name: "Stew",
            mostra_status: "published",
            mostra_published_at: new Date("2026-11-01T10:00:00.000Z"),
          },
        ])
        await createRecipe("Bean stew", "published", {
          tags: [soup.id, stew.id],
        })
        await createRecipe("Draft soup", "draft", { tags: [soup.id] })
        const deleted = await createRecipe("Old soup", "published", {
          tags: [soup.id],
        })
        await content.softDeleteTestRecipes([deleted])

        const withRecipes = await fetchStoreRoute(
          "/store/cms/tag?fields=+recipes.title&limit=1"
        )
        const withoutFields = await fetchStoreRoute("/store/cms/tag?limit=1")

        expect(withRecipes.data).toMatchObject({
          count: 2,
          limit: 1,
          offset: 0,
        })
        expect(withRecipes.data.count).toBe(withoutFields.data.count)
        expect(withRecipes.data.documents[0].id).toBe(soup.id)
        expect(withoutFields.data.documents[0].id).toBe(soup.id)
        expect(
          withRecipes.data.documents[0].recipes.map(
            ({ title }: { title: string }) => title
          )
        ).toEqual(["Bean stew"])
      })

      it("answers null for a draft related recipe, keeping its id", async () => {
        const draft = await createRecipe("Draft stock", "draft")
        const recipe = await createRecipe("Bean stew", "published", {
          related_recipe_id: draft,
        })

        const page = await fetchStoreRoute(
          "/store/cms/recipe?fields=+related_recipe.title"
        )

        expect(page.data.documents).toEqual([
          expect.objectContaining({
            id: recipe,
            related_recipe_id: draft,
            related_recipe: null,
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
        const created = await content.createTestTags(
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

      it("answers a recipe's published tags with their name, and the key of ids of those tags", async () => {
        const [soup, stew, old] = await createTags([
          { name: "Soup" },
          { name: "Stew" },
          { name: "Old", draft: true },
        ])
        const recipe = await createRecipe("Bean stew", "published", {
          tags: [soup, stew, old],
        })

        const withNames = await fetchStoreRoute(
          "/store/cms/recipe?fields=title,tag_ids,tags.name"
        )
        const idsOnly = await fetchStoreRoute(
          "/store/cms/recipe?fields=title,tag_ids"
        )

        expect(withNames.status).toBe(200)
        expect(withNames.data.documents).toHaveLength(1)
        const [document] = withNames.data.documents
        expect(document).toEqual({
          id: recipe,
          title: "Bean stew",
          tag_ids: [soup, stew].sort(),
          tags: expect.any(Array),
        })
        expect(sortByName(document.tags)).toEqual([
          {
            id: soup,
            name: "Soup",
            mostra_status: "published",
            mostra_published_at: "2026-11-01T10:00:00.000Z",
            updated_at: expect.any(String),
          },
          {
            id: stew,
            name: "Stew",
            mostra_status: "published",
            mostra_published_at: "2026-11-01T10:00:00.000Z",
            updated_at: expect.any(String),
          },
        ])
        expect(idsOnly.data.documents[0].tag_ids).toEqual(
          [soup, stew, old].sort()
        )
      })

      it("answers a whole related recipe with its media and rich text, without its hidden field, status or area", async () => {
        const image = await getContainer()
          .resolve<IFileModuleService>(Modules.FILE)
          .createFiles({
            filename: "stock.png",
            mimeType: "image/png",
            content: Buffer.from("png bytes").toString("base64"),
            access: "public",
          })
        createdKeys.push(image.id)
        const stock = await createRecipe("Stock", "published", {
          cover: image.id,
          summary: JSON.stringify(HOT),
        })
        await createRecipe("Bean stew", "published", {
          related_recipe_id: stock,
        })

        const page = await fetchStoreRoute(
          "/store/cms/recipe?fields=title,*related_recipe&order=title"
        )

        expect(page.status).toBe(200)
        const related = page.data.documents[0].related_recipe
        expect(related).toEqual(
          expect.objectContaining({
            id: stock,
            title: "Stock",
            cover: { id: image.id, url: image.url },
            summary: HOT,
            related_recipe_id: null,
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

      it("drops a hidden field of a related recipe and a path two levels deep", async () => {
        const stock = await createRecipe("Stock", "published")
        const [soup] = await createTags([{ name: "Soup" }])
        await createRecipe("Bean stew", "published", {
          related_recipe_id: stock,
          tags: [soup],
        })

        const page = await fetchStoreRoute(
          "/store/cms/recipe?fields=title,related_recipe.notes,tags.recipes.title&order=title"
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
        const recipe = await createRecipe("Bean stew", "published", {
          tags: [soup, old],
        })

        const byId = await fetchStoreRoute(
          `/store/cms/recipe/${recipe}?fields=+tags.name`
        )
        const list = await fetchStoreRoute(
          "/store/cms/recipe?fields=+tags.name"
        )

        expect(byId.status).toBe(200)
        expect(byId.data.document.tags).toEqual([
          expect.objectContaining({ id: soup, name: "Soup" }),
        ])
        expect(byId.data.document.tags).toEqual(list.data.documents[0].tags)
      })
    })

    describe("filters", () => {
      it("lists only the recipes whose filterable boolean matches", async () => {
        const vegan = await publishRecipe({ title: "Bean stew", vegan: true })
        const meat = await publishRecipe({ title: "Beef stew", vegan: false })

        const listIds = async (query: string) =>
          (
            await fetchStoreRoute(`/store/cms/recipe?${query}`)
          ).data.documents.map(({ id }: { id: string }) => id)

        expect(await listIds("vegan=true")).toEqual([vegan.id])
        expect(await listIds("vegan=false")).toEqual([meat.id])
        expect(
          (await fetchStoreRoute("/store/cms/recipe?vegan=true")).data.count
        ).toBe(1)
      })

      /**
       * Creates published recipes to filter: each with a status, labels, tags and a related recipe, the
       * newest published last, so a list answers them from the last to the first.
       *
       * @returns The tags' and the recipes' ids, in the order created.
       */
      const createFilteredRecipes = async () => {
        const tags = (
          await content.createTestTags([
            { name: "Soup" },
            { name: "Stew" },
            { name: "Salad" },
          ])
        ).map(({ id }) => id)

        /**
         * Creates a recipe published on a day of November.
         *
         * @param day - The day it was published.
         * @param recipe - Its columns and tags.
         * @returns Its id.
         */
        const createRecipe = async (
          day: number,
          recipe: Record<string, unknown>
        ) => {
          const [created] = await content.createTestRecipes([
            {
              title: `Recipe ${day}`,
              notes: "Simmer",
              mostra_status: "published",
              mostra_published_at: new Date(`2026-11-0${day}T10:00:00.000Z`),
              cooked_at: new Date(`2026-10-0${day}T18:00:00.000Z`),
              ...recipe,
            },
          ])

          return created.id
        }

        const first = await createRecipe(1, {
          status: "tested",
          labels: ["quick"],
          tags: [tags[0]],
        })
        const second = await createRecipe(2, {
          status: "draft",
          labels: ["cheap", "quick"],
          tags: [tags[0], tags[1]],
          related_recipe_id: first,
        })
        const third = await createRecipe(3, {
          labels: ["slow"],
          tags: [tags[2]],
          related_recipe_id: first,
        })
        const fourth = await createRecipe(4, { related_recipe_id: second })

        return { tags, recipes: [first, second, third, fourth] }
      }

      /**
       * Lists the ids of the published recipes a store query answers.
       *
       * @param query - The list's query.
       * @returns The ids, in the list's order.
       */
      const listRecipeIds = async (query: string) =>
        (
          await fetchStoreRoute(`/store/cms/recipe?${query}`)
        ).data.documents.map(({ id }: { id: string }) => id)

      it("lists the recipes that hold a filter's value, or any value of its list, for each kind of field", async () => {
        const { tags, recipes } = await createFilteredRecipes()
        const [first, second, third, fourth] = recipes

        expect(await listRecipeIds(`tag_ids=${tags[0]}`)).toEqual([
          second,
          first,
        ])
        expect(
          await listRecipeIds(`tag_ids[]=${tags[1]}&tag_ids[]=${tags[2]}`)
        ).toEqual([third, second])
        expect(await listRecipeIds(`related_recipe_id=${first}`)).toEqual([
          third,
          second,
        ])
        expect(
          await listRecipeIds(
            `related_recipe_id[]=${first}&related_recipe_id[]=${second}`
          )
        ).toEqual([fourth, third, second])
        expect(await listRecipeIds("status=tested")).toEqual([first])
        expect(await listRecipeIds("status[]=tested&status[]=draft")).toEqual([
          second,
          first,
        ])
        expect(await listRecipeIds("labels=quick")).toEqual([second, first])
        expect(await listRecipeIds("labels[]=cheap&labels[]=slow")).toEqual([
          third,
          second,
        ])
      })

      it("lists the recipes that match any filter of $or, each once", async () => {
        const { tags, recipes } = await createFilteredRecipes()
        const [first, second, third] = recipes

        expect(
          await listRecipeIds(
            `$or[0][status]=tested&$or[1][tag_ids]=${tags[2]}&$or[2][tag_ids]=${tags[0]}`
          )
        ).toEqual([third, second, first])
      })

      it("lists the recipes cooked in a range of dates", async () => {
        const { recipes } = await createFilteredRecipes()
        const [, second, third] = recipes

        expect(
          await listRecipeIds(
            "cooked_at[$gte]=2026-10-02&cooked_at[$lt]=2026-10-04"
          )
        ).toEqual([third, second])
      })

      it("lists the recipes cooked on a date, or on any date but it", async () => {
        const { recipes } = await createFilteredRecipes()
        const [first, second, third, fourth] = recipes

        expect(
          await listRecipeIds("cooked_at=2026-10-02T18:00:00.000Z")
        ).toEqual([second])
        expect(
          await listRecipeIds("cooked_at[$ne]=2026-10-02T18:00:00.000Z")
        ).toEqual([fourth, third, first])
        expect(
          await listRecipeIds(
            "cooked_at[$in][]=2026-10-01T18:00:00.000Z&cooked_at[$in][]=2026-10-03T18:00:00.000Z"
          )
        ).toEqual([third, first])
        expect(await listRecipeIds("cooked_at[$gt]=2026-10-03")).toEqual([
          fourth,
          third,
        ])
        expect(
          await listRecipeIds("cooked_at[$lte]=2026-10-02T18:00:00Z")
        ).toEqual([second, first])
      })

      it("lists the recipes that match every filter of $and", async () => {
        const { recipes } = await createFilteredRecipes()
        const [first, second] = recipes

        expect(
          await listRecipeIds("$and[0][labels]=quick&$and[1][status]=tested")
        ).toEqual([first])
        expect(
          await listRecipeIds(
            "$and[0][cooked_at][$gte]=2026-10-02&$and[1][cooked_at][$lt]=2026-10-03"
          )
        ).toEqual([second])
      })

      it("combines $or with a filter at the top level", async () => {
        const { tags, recipes } = await createFilteredRecipes()
        const [first, second] = recipes

        expect(
          await listRecipeIds(
            `labels=quick&$or[0][status]=tested&$or[1][tag_ids]=${tags[1]}`
          )
        ).toEqual([second, first])
        expect(
          await listRecipeIds(
            `labels=slow&$or[0][status]=tested&$or[1][tag_ids]=${tags[1]}`
          )
        ).toEqual([])
      })

      it("drops an unknown key inside $or, with the item it leaves empty", async () => {
        const { recipes } = await createFilteredRecipes()
        const [first] = recipes

        expect(
          await listRecipeIds("$or[0][foo]=1&$or[1][status]=tested")
        ).toEqual([first])
      })

      it("drops the status inside $or, so a draft stays out", async () => {
        const published = await publishRecipe({ title: "Bean stew" })
        await content.createTestRecipes([
          { title: "Draft stew", notes: "Simmer", mostra_status: "draft" },
        ])

        expect(await listRecipeIds("$or[0][mostra_status]=draft")).toEqual([
          published.id,
        ])
      })

      it("filters by nothing when $or keeps no item, and drops a $or nested in $and", async () => {
        const { recipes } = await createFilteredRecipes()

        expect(await listRecipeIds("$or[0][foo]=1")).toHaveLength(
          recipes.length
        )
        expect(
          await listRecipeIds("$and[0][$or][0][status]=tested")
        ).toHaveLength(recipes.length)
      })

      it("counts and pages the recipes a label or a tag matches, each once", async () => {
        const { tags, recipes } = await createFilteredRecipes()
        const [first] = recipes

        const byLabel = await fetchStoreRoute(
          "/store/cms/recipe?labels[]=quick&labels[]=cheap&limit=1&offset=1"
        )
        const byTag = await fetchStoreRoute(
          `/store/cms/recipe?tag_ids[]=${tags[0]}&tag_ids[]=${tags[1]}&limit=1&offset=1`
        )

        for (const page of [byLabel, byTag]) {
          expect(page.data).toMatchObject({ count: 2, limit: 1, offset: 1 })
          expect(
            page.data.documents.map(({ id }: { id: string }) => id)
          ).toEqual([first])
        }
      })

      it("answers every tag of a recipe a tag filter matches", async () => {
        const { tags, recipes } = await createFilteredRecipes()

        const page = await fetchStoreRoute(
          `/store/cms/recipe?tag_ids=${tags[1]}&fields=id,tag_ids`
        )

        expect(page.data.documents).toEqual([
          { id: recipes[1], tag_ids: [tags[0], tags[1]].sort() },
        ])
      })

      it("answers an empty page for a value no recipe holds", async () => {
        await createFilteredRecipes()

        const page = await fetchStoreRoute("/store/cms/recipe?labels=spicy")

        expect(page.data).toMatchObject({ count: 0, documents: [] })
      })

      it.each([
        ["a value that is no boolean", "/store/cms/recipe?vegan=maybe"],
        ["a field that is not filterable", "/store/cms/recipe?title=Soup"],
        ["an empty value", "/store/cms/recipe?tag_ids="],
        ["a list that holds an empty value", "/store/cms/recipe?status[]="],
        ["an unknown key", "/store/cms/recipe?foo=1"],
        ["$or that is no list", "/store/cms/recipe?$or=1"],
        ["$and that is no list", "/store/cms/recipe?$and=1"],
        [
          "a date that is no date",
          "/store/cms/recipe?cooked_at[$gte]=yesterday",
        ],
        ["the status", "/store/cms/recipe?mostra_status=draft"],
        ["the deletion date", "/store/cms/recipe?deleted_at[$exists]=true"],
        ["an operator on a boolean", "/store/cms/recipe?vegan[$ne]=true"],
        ["an operator on a select", "/store/cms/recipe?status[$ne]=tested"],
        [
          "an unknown operator on a date",
          "/store/cms/recipe?cooked_at[$foo]=2026-10-01",
        ],
        ["$like on a date", "/store/cms/recipe?cooked_at[$like]=2026-10-01"],
        ["$ilike on a date", "/store/cms/recipe?cooked_at[$ilike]=2026-10-01"],
        ["$re on a date", "/store/cms/recipe?cooked_at[$re]=2026-10-01"],
        [
          "$contains on a date",
          "/store/cms/recipe?cooked_at[$contains]=2026-10-01",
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
        const created = await content.createTestTags(
          names.map((name, index) => ({
            name,
            mostra_status: "published" as const,
            mostra_published_at: new Date(
              `2026-11-${String(names.length - index).padStart(2, "0")}T10:00:00.000Z`
            ),
          }))
        )

        return created.map(({ id }) => id)
      }

      /**
       * Creates a recipe in a status with its tags.
       *
       * @param status - Its status.
       * @param recipe - Its other columns and its tags.
       * @returns Its id.
       */
      const createTaggedRecipe = async (
        status: "draft" | "published",
        recipe: Record<string, unknown>
      ) => {
        const [created] = await content.createTestRecipes([
          {
            title: "Recipe",
            notes: "Simmer",
            mostra_status: status,
            ...recipe,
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
        (await fetchStoreRoute(`/store/cms/tag?${query}`)).data.documents.map(
          ({ id }: { id: string }) => id
        )

      /**
       * Lists the ids of the recipes a store query answers, sorted, as these recipes share no publish
       * date to order them by.
       *
       * @param query - The list's query.
       * @returns The ids, sorted.
       */
      const listSortedRecipeIds = async (query: string) =>
        (await fetchStoreRoute(`/store/cms/recipe?${query}`)).data.documents
          .map(({ id }: { id: string }) => id)
          .sort()

      /**
       * Creates recipes related through `related_recipe`, as posts point at their author: a published
       * vegan base cooked in October, a draft vegan one, and a published recipe pointing at each, and a
       * published recipe that only a draft points at.
       *
       * @returns The recipes' ids.
       */
      const createRelatedRecipes = async () => {
        const base = await createTaggedRecipe("published", {
          vegan: true,
          cooked_at: new Date("2026-10-05T18:00:00.000Z"),
        })
        const drafted = await createTaggedRecipe("draft", { vegan: true })
        const lonely = await createTaggedRecipe("published", {})
        const toBase = await createTaggedRecipe("published", {
          related_recipe_id: base,
        })
        const toDrafted = await createTaggedRecipe("published", {
          related_recipe_id: drafted,
        })
        await createTaggedRecipe("draft", { related_recipe_id: lonely })

        return { base, lonely, toBase, toDrafted }
      }

      it("lists the tags with a published recipe, each once, with their count and pages", async () => {
        const [soup, stew, drafted, deleted] = await createOrderedTags([
          "Soup",
          "Stew",
          "Drafted",
          "Deleted",
          "Empty",
        ])
        await createTaggedRecipe("published", { tags: [soup, stew] })
        await createTaggedRecipe("published", { tags: [soup] })
        await createTaggedRecipe("draft", { tags: [drafted] })
        const removed = await createTaggedRecipe("published", {
          tags: [deleted],
        })
        await content.softDeleteTestRecipes([removed])

        const first = await fetchStoreRoute(
          "/store/cms/tag?recipes[id][$exists]=true&limit=1"
        )
        const second = await fetchStoreRoute(
          "/store/cms/tag?recipes[id][$exists]=true&limit=1&offset=1"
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

      it("lists the tags whose published recipe matches the target's filter", async () => {
        const [quick, slow] = await createOrderedTags(["Quick", "Slow"])
        await createTaggedRecipe("published", { vegan: true, tags: [quick] })
        await createTaggedRecipe("published", { vegan: false, tags: [slow] })
        await createTaggedRecipe("draft", { vegan: true, tags: [slow] })

        expect(await listTagIds("recipes[vegan]=true")).toEqual([quick])
        expect(await listTagIds("recipes[vegan]=false")).toEqual([slow])
      })

      it("lists the tags that match any relation's object of $or", async () => {
        const [quick, tested, none] = await createOrderedTags([
          "Quick",
          "Tested",
          "None",
        ])
        await createTaggedRecipe("published", { vegan: true, tags: [quick] })
        await createTaggedRecipe("published", {
          status: "tested",
          tags: [tested],
        })
        await createTaggedRecipe("draft", { vegan: true, tags: [none] })

        expect(
          await listTagIds(
            "$or[0][recipes][vegan]=true&$or[1][recipes][status]=tested"
          )
        ).toEqual([quick, tested])
      })

      it("lists the tags that match the $or inside a relation's object", async () => {
        const [quick, tested] = await createOrderedTags([
          "Quick",
          "Tested",
          "None",
        ])
        await createTaggedRecipe("published", { vegan: true, tags: [quick] })
        await createTaggedRecipe("published", {
          status: "tested",
          tags: [tested],
        })

        expect(
          await listTagIds(
            "recipes[$or][0][vegan]=true&recipes[$or][1][status]=tested"
          )
        ).toEqual([quick, tested])
      })

      it("lists the tags whose published recipe was cooked in a range, through a date's operators", async () => {
        const [october, november] = await createOrderedTags([
          "October",
          "November",
        ])
        await createTaggedRecipe("published", {
          cooked_at: new Date("2026-10-10T18:00:00.000Z"),
          tags: [october],
        })
        await createTaggedRecipe("published", {
          cooked_at: new Date("2026-11-10T18:00:00.000Z"),
          tags: [november],
        })

        expect(
          await listTagIds(
            "recipes[cooked_at][$gte]=2026-10-01&recipes[cooked_at][$lt]=2026-11-01"
          )
        ).toEqual([october])
      })

      it("lists the recipes with every tag of $and, and with any tag of a list", async () => {
        const [first, second] = await createOrderedTags(["First", "Second"])
        const both = await createTaggedRecipe("published", {
          tags: [first, second],
        })
        const onlyFirst = await createTaggedRecipe("published", {
          tags: [first],
        })
        const onlySecond = await createTaggedRecipe("published", {
          tags: [second],
        })

        expect(
          await listSortedRecipeIds(
            `$and[0][tag_ids]=${first}&$and[1][tag_ids]=${second}`
          )
        ).toEqual([both])
        expect(
          await listSortedRecipeIds(`tag_ids[]=${first}&tag_ids[]=${second}`)
        ).toEqual([both, onlyFirst, onlySecond].sort())
      })

      it("applies both a key of ids and the relation's object", async () => {
        const [published] = await createOrderedTags(["Published"])
        const [drafted] = await content.createTestTags([
          { name: "Drafted", mostra_status: "draft" },
        ])
        const withPublished = await createTaggedRecipe("published", {
          tags: [published],
        })
        await createTaggedRecipe("published", { tags: [drafted.id] })

        expect(
          await listSortedRecipeIds(
            `tag_ids[]=${published}&tag_ids[]=${drafted.id}&tags[id][$exists]=true`
          )
        ).toEqual([withPublished])
        expect(
          await listSortedRecipeIds(
            `tag_ids[]=${published}&tag_ids[]=${drafted.id}`
          )
        ).toHaveLength(2)
      })

      it("lists the recipes whose published belongsTo target matches its object", async () => {
        const { toBase } = await createRelatedRecipes()

        expect(await listSortedRecipeIds("related_recipe[vegan]=true")).toEqual(
          [toBase]
        )
        expect(
          await listSortedRecipeIds("related_recipe[id][$exists]=true")
        ).toEqual([toBase])
        expect(
          await listSortedRecipeIds(
            "related_recipe[cooked_at][$gte]=2026-10-01"
          )
        ).toEqual([toBase])
      })

      it("lists the recipes that a published recipe points at, through a hasMany", async () => {
        const { base } = await createRelatedRecipes()

        expect(
          await listSortedRecipeIds("related_by[id][$exists]=true")
        ).toEqual([base])
      })

      it("lists a tag at the next read once its recipe is published", async () => {
        const [tag] = await createOrderedTags(["Soup"])
        const created = (
          await api.post(
            "/admin/cms/collections/recipe/documents",
            { title: "Bean stew", notes: "Simmer", tag_ids: [tag] },
            admin
          )
        ).data
        const before = await listTagIds("recipes[id][$exists]=true")

        await api.post(
          `/admin/cms/collections/recipe/documents/${created.document.id}/publish`,
          { mostra_base_version: created.latest_version.version },
          admin
        )

        expect(before).toEqual([])
        expect(await listTagIds("recipes[id][$exists]=true")).toEqual([tag])
      })

      it("drops an unknown key inside a relation's object", async () => {
        const [tag] = await createOrderedTags(["Soup"])
        await createTaggedRecipe("published", { tags: [tag] })

        expect(await listTagIds("recipes[foo]=1&recipes[vegan]=false")).toEqual(
          [tag]
        )
      })

      it("never matches a draft or deleted recipe, whatever status or deletion its object asks for", async () => {
        const [published, drafted, deleted] = await createOrderedTags([
          "Published",
          "Drafted",
          "Deleted",
        ])
        await createTaggedRecipe("published", { tags: [published] })
        await createTaggedRecipe("draft", { tags: [drafted] })
        const removed = await createTaggedRecipe("published", {
          tags: [deleted],
        })
        await content.softDeleteTestRecipes([removed])

        expect(await listTagIds("recipes[mostra_status]=draft")).toEqual([
          published,
        ])
        expect(
          await listTagIds("$or[0][recipes][mostra_status]=draft")
        ).toEqual([published])
        expect(await listTagIds("recipes[deleted_at][$exists]=true")).toEqual([
          published,
        ])
      })

      it.each([
        ["$exists false", "/store/cms/tag?recipes[id][$exists]=false"],
        ["$exists without a value", "/store/cms/tag?recipes[id][$exists]="],
        ["id with another operator", "/store/cms/tag?recipes[id][$eq]=trec_1"],
        [
          "a malformed date in a relation's object",
          "/store/cms/tag?recipes[cooked_at][$gte]=yesterday",
        ],
        [
          "a relation that is no relation",
          "/store/cms/tag?posts[id][$exists]=true",
        ],
      ])("answers 400 to %s", async (_label, url) => {
        expect((await fetchStoreRoute(url)).status).toBe(400)
      })
    })

    describe("cached reads", () => {
      it("lists a recipe published after an empty list was read", async () => {
        const empty = await fetchStoreRoute("/store/cms/recipe")
        const recipe = await publishRecipe({ title: "Bean stew" })
        const list = await fetchStoreRoute("/store/cms/recipe")

        expect(empty.data.documents).toEqual([])
        expect(list.data.documents).toEqual([
          expect.objectContaining({ id: recipe.id }),
        ])
      })

      it("answers a tag's recipe published after the tag was read with none", async () => {
        const [tag] = await content.createTestTags([
          {
            name: "Soup",
            mostra_status: "published",
            mostra_published_at: new Date("2026-11-01T10:00:00.000Z"),
          },
        ])
        const created = (
          await api.post(
            "/admin/cms/collections/recipe/documents",
            { title: "Bean stew", notes: "Simmer", tag_ids: [tag.id] },
            admin
          )
        ).data
        const url = `/store/cms/tag/${tag.id}?fields=+recipes.title`
        const before = await fetchStoreRoute(url)

        await api.post(
          `/admin/cms/collections/recipe/documents/${created.document.id}/publish`,
          { mostra_base_version: created.latest_version.version },
          admin
        )
        const after = await fetchStoreRoute(url)

        expect(before.data.document.recipes).toEqual([])
        expect(
          after.data.document.recipes.map(
            ({ title }: { title: string }) => title
          )
        ).toEqual(["Bean stew"])
      })

      it("stops serving a recipe unpublished after it was read", async () => {
        const recipe = await publishRecipe({ title: "Bean stew" })
        const before = await fetchStoreRoute(`/store/cms/recipe/${recipe.id}`)

        await api.post(
          `/admin/cms/collections/recipe/documents/${recipe.id}/unpublish`,
          {},
          admin
        )

        expect(before.status).toBe(200)
        expect(
          (await fetchStoreRoute(`/store/cms/recipe/${recipe.id}`)).status
        ).toBe(404)
      })

      it("keeps the published answer while a draft waits, and answers the draft once published", async () => {
        const recipe = await publishRecipe({
          title: "Bean stew",
          sections: [
            { mostra_block_type: "step", heading: "Chop" },
            { mostra_block_type: "step", heading: "Cook" },
          ],
        })
        const url = `/store/cms/recipe/${recipe.id}`
        const before = await fetchStoreRoute(url)
        const [kept] = before.data.document.sections

        const draft = (
          await api.post(
            `/admin/cms/collections/recipe/documents/${recipe.id}`,
            {
              title: "Bean soup",
              sections: [
                { id: kept.id, mostra_block_type: "step", heading: "Chop" },
              ],
              mostra_base_version: recipe.version,
            },
            admin
          )
        ).data
        const waiting = await fetchStoreRoute(url)

        await api.post(
          `/admin/cms/collections/recipe/documents/${recipe.id}/publish`,
          { mostra_base_version: draft.latest_version.version },
          admin
        )
        const after = await fetchStoreRoute(url)

        expect(waiting.data).toEqual(before.data)
        expect(after.data.document.title).toBe("Bean soup")
        expect(after.data.document.sections).toEqual([
          { id: kept.id, mostra_block_type: "step", heading: "Chop", tips: [] },
        ])
      })
    })
  },
})
