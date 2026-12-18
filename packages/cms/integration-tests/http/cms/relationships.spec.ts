import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { TEST_CONTENT_MODULE } from "../../modules/test-content"
import type TestContentModuleService from "../../modules/test-content/service"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { createStoreHeaders } from "../../utils/store"

jest.setTimeout(60 * 1000)

type Headers = { headers: Record<string, string> }

/**
 * The relationship fields of the test module: the settings' featured recipe and a recipe's related one.
 * A write takes an id that names a live recipe, a draft included, and refuses one that names none, at
 * the create, the update, the publish of a draft, the restore of a version and the `validate` route; the
 * references route answers the rows pointing at a document.
 *
 * A recipe's tags, a `manyToMany` under `tag_ids`: a write replaces the set and `[]` clears it, a draft of a
 * published recipe keeps the published tags until it is published, a restore brings a version's tags
 * back, and the Admin and the store answer the ids sorted. Every id must name a live tag; a deleted tag
 * leaves every read, a cached store read included, and its references list the recipes that hold it.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let admin: Headers
    let store: Headers
    let content: TestContentModuleService

    beforeEach(async () => {
      admin = await createAdminHeaders(getContainer())
      store = await createStoreHeaders(getContainer())
      content =
        getContainer().resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
    })

    /**
     * Posts to a collection's Admin route and answers the response, a refused one included.
     *
     * @param path - The path under `/admin/cms/collections/`.
     * @param body - The body.
     * @returns The response.
     */
    const post = (path: string, body: Record<string, unknown>) =>
      getResponse(api.post(`/admin/cms/collections/${path}`, body, admin))

    /**
     * Creates a draft recipe in the database.
     *
     * @param title - Its title.
     * @returns Its id.
     */
    const createDraftRecipe = async (title: string): Promise<string> =>
      (await content.createTestRecipes([{ title, notes: "Simmer" }]))[0].id

    /**
     * Creates a recipe and soft-deletes it.
     *
     * @returns Its id.
     */
    const createDeletedRecipe = async (): Promise<string> => {
      const id = await createDraftRecipe("Gone soup")

      await content.softDeleteTestRecipes([id])

      return id
    }

    describe("the settings' featured recipe", () => {
      it("takes a draft recipe's id and answers it in the Admin's read", async () => {
        const recipeId = await createDraftRecipe("Bean stew")

        const created = await post("settings/documents", {
          featured_note: "Free delivery",
          featured_recipe_id: recipeId,
        })
        const read = await api.get(
          `/admin/cms/collections/settings/documents/${created.data.document.id}`,
          admin
        )

        expect(created.status).toBe(200)
        expect(read.data.document.featured_recipe_id).toBe(recipeId)
      })

      it("takes null for no recipe", async () => {
        const created = await post("settings/documents", {
          featured_note: "Free delivery",
          featured_recipe_id: null,
        })

        expect(created.status).toBe(200)
        expect(created.data.document.featured_recipe_id).toBeNull()
      })

      it("refuses a deleted recipe's id, at its field", async () => {
        const recipeId = await createDeletedRecipe()

        const created = await post("settings/documents", {
          featured_note: "Free delivery",
          featured_recipe_id: recipeId,
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toBe(
          `featured_recipe_id: The document "${recipeId}" was not found`
        )
      })

      it("refuses an empty id", async () => {
        const created = await post("settings/documents", {
          featured_recipe_id: "",
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toContain(
          "featured_recipe_id: Send null for no document, not an empty id"
        )
      })

      it("refuses a deleted recipe's id at an update", async () => {
        const created = await post("settings/documents", { title: "Main" })
        const recipeId = await createDeletedRecipe()

        const updated = await post(
          `settings/documents/${created.data.document.id}`,
          {
            featured_note: "Free delivery",
            featured_recipe_id: recipeId,
            mostra_base_version: null,
          }
        )

        expect(updated.status).toBe(400)
        expect(updated.data.message).toBe(
          `featured_recipe_id: The document "${recipeId}" was not found`
        )
      })

      it("reports a deleted recipe's id through the validate route", async () => {
        const recipeId = await createDeletedRecipe()

        const validated = await post("settings/validate", {
          featured_recipe_id: recipeId,
        })

        expect(validated.status).toBe(200)
        expect(validated.data.errors).toContainEqual({
          path: "featured_recipe_id",
          message: `The document "${recipeId}" was not found`,
        })
      })
    })

    describe("GET /admin/cms/collections/:collection/documents/:id/references", () => {
      it("answers the settings pointing at a recipe", async () => {
        const recipeId = await createDraftRecipe("Bean stew")
        const settings = await post("settings/documents", {
          featured_note: "Free delivery",
          featured_recipe_id: recipeId,
        })

        const response = await api.get(
          `/admin/cms/collections/recipe/documents/${recipeId}/references`,
          admin
        )

        expect(response.status).toBe(200)
        expect(response.data).toEqual({
          references: [
            {
              collection: "settings",
              field: "featured_recipe_id",
              id: settings.data.document.id,
            },
          ],
        })
      })

      it("answers 404 for a deleted recipe", async () => {
        const recipeId = await createDeletedRecipe()

        const response = await getResponse(
          api.get(
            `/admin/cms/collections/recipe/documents/${recipeId}/references`,
            admin
          )
        )

        expect(response.status).toBe(404)
      })
    })

    describe("a recipe's related recipe", () => {
      /**
       * Creates a recipe through the Admin, its first version recorded.
       *
       * @param body - Its values over a title and notes.
       * @returns Its id.
       */
      const createRecipe = async (
        body: Record<string, unknown> = {}
      ): Promise<string> =>
        (
          await post("recipe/documents", {
            title: "Bean stew",
            notes: "Simmer",
            ...body,
          })
        ).data.document.id

      it("takes the recipe itself", async () => {
        const id = await createRecipe()

        const updated = await post(`recipe/documents/${id}`, {
          related_recipe_id: id,
          mostra_base_version: 1,
        })

        expect(updated.status).toBe(200)
        expect(updated.data.document.related_recipe_id).toBe(id)
      })

      it("refuses at its publish a draft pointing at a recipe deleted since", async () => {
        const relatedId = await createDraftRecipe("Pea soup")
        const id = await createRecipe()
        await post(`recipe/documents/${id}/publish`, { mostra_base_version: 1 })
        const saved = await post(`recipe/documents/${id}`, {
          related_recipe_id: relatedId,
          mostra_base_version: 2,
        })

        await content.softDeleteTestRecipes([relatedId])

        const published = await post(`recipe/documents/${id}/publish`, {
          mostra_base_version: 3,
        })

        expect(saved.status).toBe(200)
        expect(published.status).toBe(400)
        expect(published.data.message).toBe(
          `related_recipe_id: The document "${relatedId}" was not found`
        )
      })

      it("refuses a restore of a version whose related recipe is gone", async () => {
        const relatedId = await createDraftRecipe("Pea soup")
        const id = await createRecipe({ related_recipe_id: relatedId })
        await post(`recipe/documents/${id}`, {
          related_recipe_id: null,
          mostra_base_version: 1,
        })
        const first = (
          await api.get(
            `/admin/cms/collections/recipe/documents/${id}/versions`,
            admin
          )
        ).data.versions.at(-1)

        await content.softDeleteTestRecipes([relatedId])

        const restored = await post(
          `recipe/documents/${id}/versions/${first.id}/restore`,
          { mostra_base_version: 2 }
        )

        expect(restored.status).toBe(400)
        expect(restored.data.message).toBe(
          `related_recipe_id: The document "${relatedId}" was not found`
        )
      })
    })

    describe("a recipe's tags", () => {
      /**
       * Creates tags in the database, each named after its id's place.
       *
       * @param count - How many.
       * @returns Their ids, in the order created.
       */
      const createTags = async (count: number): Promise<string[]> => {
        const names = Array.from({ length: count }, (_, index) => ({
          name: `Tag ${index + 1}`,
        }))

        return (await content.createTestTags(names)).map(({ id }) => id)
      }

      /**
       * Creates a recipe through the Admin, its first version recorded.
       *
       * @param tagIds - Its tags.
       * @returns The response's document.
       */
      const createRecipe = async (tagIds: string[]) =>
        (
          await post("recipe/documents", {
            title: "Bean stew",
            notes: "Simmer",
            tag_ids: tagIds,
          })
        ).data.document

      /**
       * Reads a recipe from the store.
       *
       * @param id - The recipe's id.
       * @returns The store's document.
       */
      const readStoreRecipe = async (id: string) =>
        (await api.get(`/store/cms/recipe/${id}`, store)).data.document

      it("writes, replaces and clears a recipe's tags", async () => {
        const [first, second, third] = await createTags(3)
        const created = await createRecipe([first, second])

        const replaced = await post(`recipe/documents/${created.id}`, {
          tag_ids: [third],
          mostra_base_version: 1,
        })
        const cleared = await post(`recipe/documents/${created.id}`, {
          tag_ids: [],
          mostra_base_version: 2,
        })
        const [stored] = await content.listTestRecipes(
          { id: created.id },
          { relations: ["tags"] }
        )

        expect(created.tag_ids).toEqual([first, second].sort())
        expect(replaced.data.document.tag_ids).toEqual([third])
        expect(cleared.data.document.tag_ids).toEqual([])
        expect(stored.tags).toEqual([])
      })

      it("refuses a tag held twice, at its field", async () => {
        const [first] = await createTags(1)

        const created = await post("recipe/documents", {
          notes: "Simmer",
          tag_ids: [first, first],
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toContain(
          "tag_ids: Choose each document once"
        )
      })

      it("keeps a published recipe's tags until its draft is published, and the store answers them sorted", async () => {
        const [first, second, third] = await createTags(3)
        const created = await createRecipe([second, first])
        await post(`recipe/documents/${created.id}/publish`, {
          mostra_base_version: 1,
        })
        const published = await readStoreRecipe(created.id)

        await post(`recipe/documents/${created.id}`, {
          tag_ids: [third],
          mostra_base_version: 2,
        })
        const whileDraft = await readStoreRecipe(created.id)

        await post(`recipe/documents/${created.id}/publish`, {
          mostra_base_version: 3,
        })
        const republished = await readStoreRecipe(created.id)

        expect(published.tag_ids).toEqual([first, second].sort())
        expect(whileDraft.tag_ids).toEqual([first, second].sort())
        expect(republished.tag_ids).toEqual([third])
      })

      it("refuses each tag that names no live tag, at its field", async () => {
        const [first, deleted] = await createTags(2)
        await content.softDeleteTestTags([deleted])

        const created = await post("recipe/documents", {
          notes: "Simmer",
          tag_ids: [first, deleted, "ttag_unknown"],
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toContain(
          `tag_ids: The document "${deleted}" was not found`
        )
        expect(created.data.message).toContain(
          'tag_ids: The document "ttag_unknown" was not found'
        )
      })

      it("leaves a deleted tag out of the reads, and refuses the next save that still sends it", async () => {
        const [kept, deleted] = await createTags(2)
        const created = await createRecipe([kept, deleted])

        await content.softDeleteTestTags([deleted])
        const read = await api.get(
          `/admin/cms/collections/recipe/documents/${created.id}`,
          admin
        )
        const saved = await post(`recipe/documents/${created.id}`, {
          tag_ids: [kept, deleted],
          mostra_base_version: 1,
        })

        expect(read.data.document.tag_ids).toEqual([kept])
        expect(saved.status).toBe(400)
        expect(saved.data.message).toBe(
          `tag_ids: The document "${deleted}" was not found`
        )
      })

      it("clears a cached store read of a recipe when one of its tags is deleted", async () => {
        const [kept, deleted] = await createTags(2)
        const created = await createRecipe([kept, deleted])
        await post(`recipe/documents/${created.id}/publish`, {
          mostra_base_version: 1,
        })
        const cached = await readStoreRecipe(created.id)

        await api.delete(
          `/admin/cms/collections/tag/documents/${deleted}`,
          admin
        )
        const afterDelete = await readStoreRecipe(created.id)

        expect(cached.tag_ids).toEqual([kept, deleted].sort())
        expect(afterDelete.tag_ids).toEqual([kept])
      })

      it("answers the recipes that hold a tag as its references", async () => {
        const [tag] = await createTags(1)
        const created = await createRecipe([tag])

        const response = await api.get(
          `/admin/cms/collections/tag/documents/${tag}/references`,
          admin
        )

        expect(response.data).toEqual({
          references: [
            { collection: "recipe", field: "tag_ids", id: created.id },
          ],
        })
      })

      it("brings a version's tags back at a restore", async () => {
        const [first, second] = await createTags(2)
        const created = await createRecipe([first])
        await post(`recipe/documents/${created.id}`, {
          tag_ids: [second],
          mostra_base_version: 1,
        })
        const firstVersion = (
          await api.get(
            `/admin/cms/collections/recipe/documents/${created.id}/versions`,
            admin
          )
        ).data.versions.at(-1)

        const restored = await post(
          `recipe/documents/${created.id}/versions/${firstVersion.id}/restore`,
          { mostra_base_version: 2 }
        )

        expect(restored.status).toBe(200)
        expect(restored.data.document.tag_ids).toEqual([first])
      })
    })
  },
})
