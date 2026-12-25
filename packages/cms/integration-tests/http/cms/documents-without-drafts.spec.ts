import type { ICachingModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { formatCollectionCacheTag } from "../../../src/lib/cache/format-collection-cache-tag"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { createStoreHeaders } from "../../utils/store"
import { TEST_CONTENT_MODULE } from "../../modules/test-content"
import type TestContentModuleService from "../../modules/test-content/service"

jest.setTimeout(60 * 1000)

type Headers = { headers: Record<string, string> }

/**
 * The routes of a collection without drafts, the test module's tags. A create answers a published document
 * the store lists at once, and a save changes what the store answers at once. A create without what a publish
 * needs is refused. A save needs only the required fields of the sections it changes. The routes of drafts
 * and versions answer 400. A link of the site settings is created without its required label, which has a default,
 * and is refused with the label sent empty.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let admin: Headers
    let store: Headers

    beforeEach(async () => {
      admin = await createAdminHeaders(getContainer())
      store = await createStoreHeaders(getContainer())

      // The database is emptied between tests without events, so the cache is cleared by hand.
      await getContainer()
        .resolve<ICachingModuleService>(Modules.CACHING)
        .clear({ tags: [formatCollectionCacheTag({ key: "TestPostTag" })] })
    })

    /**
     * Creates a tag through the Admin.
     *
     * @param body - The tag's columns.
     * @returns The response.
     */
    const createTag = (body: Record<string, unknown>) =>
      getResponse(
        api.post("/admin/cms/collections/post_tag/documents", body, admin)
      )

    it("answers a created tag published, and the store lists it at once", async () => {
      const emptyList = await api.get("/store/cms/post_tag", store)
      const created = await createTag({ name: "Spicy", description: "Hot" })
      const list = await api.get("/store/cms/post_tag", store)

      expect(emptyList.data.documents).toEqual([])
      expect(created.status).toBe(200)
      expect(created.data.document).toMatchObject({
        name: "Spicy",
        mostra_status: "published",
      })
      expect(created.data.latest_version).toBeNull()
      expect(list.data.documents.map(({ name }) => name)).toEqual(["Spicy"])
    })

    it("changes what the store answers at the save", async () => {
      const created = await createTag({ name: "Spicy", description: "Hot" })
      const id = created.data.document.id
      const before = await api.get(`/store/cms/post_tag/${id}`, store)

      await api.post(
        `/admin/cms/collections/post_tag/documents/${id}`,
        { name: "Mild", mostra_base_version: null },
        admin
      )
      const after = await api.get(`/store/cms/post_tag/${id}`, store)

      expect(before.data.document.name).toBe("Spicy")
      expect(after.data.document.name).toBe("Mild")
    })

    it.each([
      ["POST", "publish", { mostra_base_version: null }],
      ["POST", "unpublish", {}],
      ["POST", "discard", { mostra_base_version: null }],
      ["GET", "versions", undefined],
      ["GET", "versions/cmsver_1", undefined],
      ["POST", "versions/cmsver_1/restore", { mostra_base_version: null }],
    ])("answers 400 to %s .../%s on a tag", async (method, path, body) => {
      const created = await createTag({ name: "Spicy", description: "Hot" })
      const url = `/admin/cms/collections/post_tag/documents/${created.data.document.id}/${path}`
      const response = await getResponse(
        method === "GET" ? api.get(url, admin) : api.post(url, body, admin)
      )

      expect(response.status).toBe(400)
      expect(response.data.message).toBe(
        "Drafts and versions are off for this collection, so changes go live when saved."
      )
    })

    describe("a tag stored without its required description", () => {
      let id: string

      beforeEach(async () => {
        const [tag] = await getContainer()
          .resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
          .createTestPostTags([{ name: "Spicy", slug: "spicy" }])
        id = tag.id
      })

      /**
       * Saves the tag through the Admin.
       *
       * @param body - The columns to save.
       * @returns The response.
       */
      const updateTag = (body: Record<string, unknown>) =>
        getResponse(
          api.post(
            `/admin/cms/collections/post_tag/documents/${id}`,
            { ...body, mostra_base_version: null },
            admin
          )
        )

      it("saves the name, which is in another section", async () => {
        const updated = await updateTag({ name: "Mild" })

        expect(updated.status).toBe(200)
        expect(updated.data.document).toMatchObject({
          name: "Mild",
          description: null,
        })
      })

      it("saves the slug alone, although it is in the description's section, and refuses the description sent empty", async () => {
        const saved = await updateTag({ slug: "mild" })
        const refused = await updateTag({ description: null })

        expect(saved.status).toBe(200)
        expect(saved.data.document).toMatchObject({
          slug: "mild",
          description: null,
        })
        expect(refused.status).toBe(400)
        expect(refused.data.message).toBe("description: Required")
      })

      it("builds a slug that is stored empty from the stored name, whatever the save sends", async () => {
        const [tag] = await getContainer()
          .resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
          .createTestPostTags([{ name: "Spicy", slug: null }])
        id = tag.id

        const updated = await updateTag({ description: "Hot" })

        expect(updated.status).toBe(200)
        expect(updated.data.document).toMatchObject({
          name: "Spicy",
          slug: "spicy-2",
          description: "Hot",
        })
      })
    })

    describe("a link, whose required label has a default", () => {
      /**
       * Creates a link through the Admin.
       *
       * @param body - The link's columns.
       * @returns The response.
       */
      const createLink = (body: Record<string, unknown>) =>
        getResponse(
          api.post("/admin/cms/collections/menu_link/documents", body, admin)
        )

      it("is created with the default when the body leaves the label out", async () => {
        const created = await createLink({ url: "/about" })

        expect(created.status).toBe(200)
        expect(created.data.document).toMatchObject({
          label: "Learn more",
          url: "/about",
        })
      })

      it("is refused when the body sends the label empty", async () => {
        const created = await createLink({ label: null, url: "/about" })

        expect(created.status).toBe(400)
        expect(created.data.message).toBe("label: Required")
      })
    })

    it("answers the errors of both changed sections and writes nothing when each misses its required field", async () => {
      const created = await createTag({ name: "Spicy", description: "Hot" })
      const id = created.data.document.id
      const updated = await getResponse(
        api.post(
          `/admin/cms/collections/post_tag/documents/${id}`,
          { name: null, description: null, mostra_base_version: null },
          admin
        )
      )
      const read = await api.get(`/store/cms/post_tag/${id}`, store)

      expect(updated.status).toBe(400)
      expect(updated.data.message.split("\n").sort()).toEqual([
        "description: Required",
        "name: Required",
      ])
      expect(read.data.document).toMatchObject({
        name: "Spicy",
        description: "Hot",
      })
    })

    it("refuses a tag without what a publish needs", async () => {
      const created = await createTag({ name: "Spicy" })

      expect(created.status).toBe(400)
      expect(created.data.message).toContain("description")
    })

    it("answers what a create misses, the fields a publish needs among them, at once", async () => {
      const created = await createTag({ name: null })
      const [, count] = await getContainer()
        .resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
        .listAndCountTestPostTags()

      expect(created.status).toBe(400)
      expect(created.data.message.split("\n").sort()).toEqual([
        "description: Required",
        "name: Required",
      ])
      expect(count).toBe(0)
    })
  },
})
