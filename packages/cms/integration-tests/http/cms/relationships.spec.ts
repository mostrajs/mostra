import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { TEST_CONTENT_MODULE } from "../../modules/test-content"
import type TestContentModuleService from "../../modules/test-content/service"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { createStoreHeaders } from "../../utils/store"

jest.setTimeout(60 * 1000)

type Headers = { headers: Record<string, string> }

/**
 * The relationship fields of the test module: the site settings' featured post and a post's related one.
 * A write takes an id that names a live post, a draft included, and refuses one that names none, at
 * the create, the update, the publish of a draft, the restore of a version and the `validate` route; the
 * references route answers the rows pointing at a document.
 *
 * A post's tags, a `manyToMany` under `tag_ids`: a write replaces the set and `[]` clears it, a draft of a
 * published post keeps the published tags until it is published, a restore brings a version's tags
 * back, and the Admin and the store answer the ids sorted. Every id must name a live tag; a deleted tag
 * leaves every read, a cached store read included, and its references list the posts that hold it.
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
     * Creates a draft post in the database.
     *
     * @param title - Its title.
     * @returns Its id.
     */
    const createDraftPost = async (title: string): Promise<string> =>
      (await content.createTestPosts([{ title, notes: "Simmer" }]))[0].id

    /**
     * Creates a post and soft-deletes it.
     *
     * @returns Its id.
     */
    const createDeletedPost = async (): Promise<string> => {
      const id = await createDraftPost("Gone soup")

      await content.softDeleteTestPosts([id])

      return id
    }

    describe("the site settings' featured post", () => {
      it("takes a draft post's id and answers it in the Admin's read", async () => {
        const postId = await createDraftPost("Bean stew")

        const created = await post("site_settings/documents", {
          announcement: "Free delivery",
          featured_post_id: postId,
        })
        const read = await api.get(
          `/admin/cms/collections/site_settings/documents/${created.data.document.id}`,
          admin
        )

        expect(created.status).toBe(200)
        expect(read.data.document.featured_post_id).toBe(postId)
      })

      it("takes null for no post", async () => {
        const created = await post("site_settings/documents", {
          announcement: "Free delivery",
          featured_post_id: null,
        })

        expect(created.status).toBe(200)
        expect(created.data.document.featured_post_id).toBeNull()
      })

      it("refuses a deleted post's id, at its field", async () => {
        const postId = await createDeletedPost()

        const created = await post("site_settings/documents", {
          announcement: "Free delivery",
          featured_post_id: postId,
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toBe(
          `featured_post_id: The document "${postId}" was not found`
        )
      })

      it("refuses an empty id", async () => {
        const created = await post("site_settings/documents", {
          featured_post_id: "",
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toContain(
          "featured_post_id: Send null for no document, not an empty id"
        )
      })

      it("refuses a deleted post's id at an update", async () => {
        const created = await post("site_settings/documents", { title: "Main" })
        const postId = await createDeletedPost()

        const updated = await post(
          `site_settings/documents/${created.data.document.id}`,
          {
            announcement: "Free delivery",
            featured_post_id: postId,
            mostra_base_version: null,
          }
        )

        expect(updated.status).toBe(400)
        expect(updated.data.message).toBe(
          `featured_post_id: The document "${postId}" was not found`
        )
      })

      it("reports a deleted post's id through the validate route", async () => {
        const postId = await createDeletedPost()

        const validated = await post("site_settings/validate", {
          featured_post_id: postId,
        })

        expect(validated.status).toBe(200)
        expect(validated.data.errors).toContainEqual({
          path: "featured_post_id",
          message: `The document "${postId}" was not found`,
        })
      })
    })

    describe("GET /admin/cms/collections/:collection/documents/:id/references", () => {
      it("answers the site settings pointing at a post", async () => {
        const postId = await createDraftPost("Bean stew")
        const siteSettings = await post("site_settings/documents", {
          announcement: "Free delivery",
          featured_post_id: postId,
        })

        const response = await api.get(
          `/admin/cms/collections/post/documents/${postId}/references`,
          admin
        )

        expect(response.status).toBe(200)
        expect(response.data).toEqual({
          references: [
            {
              collection: "site_settings",
              field: "featured_post_id",
              id: siteSettings.data.document.id,
            },
          ],
        })
      })

      it("answers 404 for a deleted post", async () => {
        const postId = await createDeletedPost()

        const response = await getResponse(
          api.get(
            `/admin/cms/collections/post/documents/${postId}/references`,
            admin
          )
        )

        expect(response.status).toBe(404)
      })
    })

    describe("a post's related post", () => {
      /**
       * Creates a post through the Admin, its first version recorded.
       *
       * @param body - Its values over a title and notes.
       * @returns Its id.
       */
      const createPost = async (
        body: Record<string, unknown> = {}
      ): Promise<string> =>
        (
          await post("post/documents", {
            title: "Bean stew",
            notes: "Simmer",
            ...body,
          })
        ).data.document.id

      it("takes the post itself", async () => {
        const id = await createPost()

        const updated = await post(`post/documents/${id}`, {
          related_post_id: id,
          mostra_base_version: 1,
        })

        expect(updated.status).toBe(200)
        expect(updated.data.document.related_post_id).toBe(id)
      })

      it("refuses at its publish a draft pointing at a post deleted since", async () => {
        const relatedId = await createDraftPost("Pea soup")
        const id = await createPost()
        await post(`post/documents/${id}/publish`, { mostra_base_version: 1 })
        const saved = await post(`post/documents/${id}`, {
          related_post_id: relatedId,
          mostra_base_version: 2,
        })

        await content.softDeleteTestPosts([relatedId])

        const published = await post(`post/documents/${id}/publish`, {
          mostra_base_version: 3,
        })

        expect(saved.status).toBe(200)
        expect(published.status).toBe(400)
        expect(published.data.message).toBe(
          `related_post_id: The document "${relatedId}" was not found`
        )
      })

      it("refuses a restore of a version whose related post is gone", async () => {
        const relatedId = await createDraftPost("Pea soup")
        const id = await createPost({ related_post_id: relatedId })
        await post(`post/documents/${id}`, {
          related_post_id: null,
          mostra_base_version: 1,
        })
        const first = (
          await api.get(
            `/admin/cms/collections/post/documents/${id}/versions`,
            admin
          )
        ).data.versions.at(-1)

        await content.softDeleteTestPosts([relatedId])

        const restored = await post(
          `post/documents/${id}/versions/${first.id}/restore`,
          { mostra_base_version: 2 }
        )

        expect(restored.status).toBe(400)
        expect(restored.data.message).toBe(
          `related_post_id: The document "${relatedId}" was not found`
        )
      })
    })

    describe("a post's tags", () => {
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

        return (await content.createTestPostTags(names)).map(({ id }) => id)
      }

      /**
       * Creates a post through the Admin, its first version recorded.
       *
       * @param tagIds - Its tags.
       * @returns The response's document.
       */
      const createPost = async (tagIds: string[]) =>
        (
          await post("post/documents", {
            title: "Bean stew",
            notes: "Simmer",
            tag_ids: tagIds,
          })
        ).data.document

      /**
       * Reads a post from the store.
       *
       * @param id - The post's id.
       * @returns The store's document.
       */
      const readStorePost = async (id: string) =>
        (await api.get(`/store/cms/post/${id}`, store)).data.document

      it("writes, replaces and clears a post's tags", async () => {
        const [first, second, third] = await createTags(3)
        const created = await createPost([first, second])

        const replaced = await post(`post/documents/${created.id}`, {
          tag_ids: [third],
          mostra_base_version: 1,
        })
        const cleared = await post(`post/documents/${created.id}`, {
          tag_ids: [],
          mostra_base_version: 2,
        })
        const [stored] = await content.listTestPosts(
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

        const created = await post("post/documents", {
          notes: "Simmer",
          tag_ids: [first, first],
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toContain(
          "tag_ids: Choose each document once"
        )
      })

      it("keeps a published post's tags until its draft is published, and the store answers them sorted", async () => {
        const [first, second, third] = await createTags(3)
        const created = await createPost([second, first])
        await post(`post/documents/${created.id}/publish`, {
          mostra_base_version: 1,
        })
        const published = await readStorePost(created.id)

        await post(`post/documents/${created.id}`, {
          tag_ids: [third],
          mostra_base_version: 2,
        })
        const whileDraft = await readStorePost(created.id)

        await post(`post/documents/${created.id}/publish`, {
          mostra_base_version: 3,
        })
        const republished = await readStorePost(created.id)

        expect(published.tag_ids).toEqual([first, second].sort())
        expect(whileDraft.tag_ids).toEqual([first, second].sort())
        expect(republished.tag_ids).toEqual([third])
      })

      it("refuses each tag that names no live tag, at its field", async () => {
        const [first, deleted] = await createTags(2)
        await content.softDeleteTestPostTags([deleted])

        const created = await post("post/documents", {
          notes: "Simmer",
          tag_ids: [first, deleted, "tptag_unknown"],
        })

        expect(created.status).toBe(400)
        expect(created.data.message).toContain(
          `tag_ids: The document "${deleted}" was not found`
        )
        expect(created.data.message).toContain(
          'tag_ids: The document "tptag_unknown" was not found'
        )
      })

      it("leaves a deleted tag out of the reads, and refuses the next save that still sends it", async () => {
        const [kept, deleted] = await createTags(2)
        const created = await createPost([kept, deleted])

        await content.softDeleteTestPostTags([deleted])
        const read = await api.get(
          `/admin/cms/collections/post/documents/${created.id}`,
          admin
        )
        const saved = await post(`post/documents/${created.id}`, {
          tag_ids: [kept, deleted],
          mostra_base_version: 1,
        })

        expect(read.data.document.tag_ids).toEqual([kept])
        expect(saved.status).toBe(400)
        expect(saved.data.message).toBe(
          `tag_ids: The document "${deleted}" was not found`
        )
      })

      it("clears a cached store read of a post when one of its tags is deleted", async () => {
        const [kept, deleted] = await createTags(2)
        const created = await createPost([kept, deleted])
        await post(`post/documents/${created.id}/publish`, {
          mostra_base_version: 1,
        })
        const cached = await readStorePost(created.id)

        await api.delete(
          `/admin/cms/collections/post_tag/documents/${deleted}`,
          admin
        )
        const afterDelete = await readStorePost(created.id)

        expect(cached.tag_ids).toEqual([kept, deleted].sort())
        expect(afterDelete.tag_ids).toEqual([kept])
      })

      it("answers the posts that hold a tag as its references", async () => {
        const [tag] = await createTags(1)
        const created = await createPost([tag])

        const response = await api.get(
          `/admin/cms/collections/post_tag/documents/${tag}/references`,
          admin
        )

        expect(response.data).toEqual({
          references: [
            { collection: "post", field: "tag_ids", id: created.id },
          ],
        })
      })

      it("brings a version's tags back at a restore", async () => {
        const [first, second] = await createTags(2)
        const created = await createPost([first])
        await post(`post/documents/${created.id}`, {
          tag_ids: [second],
          mostra_base_version: 1,
        })
        const firstVersion = (
          await api.get(
            `/admin/cms/collections/post/documents/${created.id}/versions`,
            admin
          )
        ).data.versions.at(-1)

        const restored = await post(
          `post/documents/${created.id}/versions/${firstVersion.id}/restore`,
          { mostra_base_version: 2 }
        )

        expect(restored.status).toBe(200)
        expect(restored.data.document.tag_ids).toEqual([first])
      })
    })
  },
})
