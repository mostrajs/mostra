import type { ICachingModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { buildCollectionCacheTag } from "../../../src/lib/cache/build-collection-cache-tag"
import { createAdminHeaders } from "../../utils/admin"
import { createStoreHeaders } from "../../utils/store"

jest.setTimeout(60 * 1000)

type Headers = { headers: Record<string, string> }

/** An error the test client throws, with the response it got. */
type ResponseError = { response: { status: number; data: { message: string } } }

/**
 * The routes of a singleton, the test module's settings: the store reads none before the first create,
 * the first create and an update pass, and a second create and a delete answer 400. The FAQ, a
 * singleton with areas, is created with its blocks, keeps what a save leaves out, and refuses a first
 * create without its required title.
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
        .clear({
          tags: [
            buildCollectionCacheTag({ key: "TestSettings" }),
            buildCollectionCacheTag({ key: "TestFaq" }),
          ],
        })
    })

    /**
     * Creates the settings document through the Admin.
     *
     * @param body - The document's columns.
     * @returns The response.
     */
    const createSettings = (body: Record<string, unknown>) =>
      api
        .post("/admin/cms/collections/settings/documents", body, admin)
        .catch((error: ResponseError) => error.response) as Promise<{
        status: number
        data: Record<string, any>
      }>

    it("answers the store no settings before the first create", async () => {
      const response = await api.get("/store/cms/settings?limit=1", store)

      expect(response.data).toMatchObject({ documents: [], count: 0 })
    })

    it("creates the settings and saves a change the store reads", async () => {
      const created = await createSettings({ title: "Main" })
      const id = created.data.document.id
      const updated = await api.post(
        `/admin/cms/collections/settings/documents/${id}`,
        { featured_note: "Free delivery", mostra_base_version: null },
        admin
      )
      const read = await api.get("/store/cms/settings?limit=1", store)

      expect(created.status).toBe(200)
      expect(updated.status).toBe(200)
      expect(read.data.documents).toMatchObject([
        { title: "Main", featured_note: "Free delivery" },
      ])
    })

    it("answers 400 to a second create", async () => {
      await createSettings({ title: "Main" })
      const second = await createSettings({ title: "Second" })

      expect(second.status).toBe(400)
      expect(second.data.message).toBe(
        "This collection holds one document, which already exists. Edit it instead."
      )
    })

    it("answers 400 to a delete", async () => {
      const created = await createSettings({ title: "Main" })
      const response = await api
        .delete(
          `/admin/cms/collections/settings/documents/${created.data.document.id}`,
          admin
        )
        .catch((error: ResponseError) => error.response)

      expect(response.status).toBe(400)
      expect(response.data.message).toBe(
        "This collection holds one document, which cannot be deleted. Edit it instead."
      )
    })

    describe("a singleton with areas, the FAQ", () => {
      /**
       * Creates the FAQ document through the Admin.
       *
       * @param body - The document's columns and areas.
       * @returns The response.
       */
      const createFaq = (body: Record<string, unknown>) =>
        api
          .post("/admin/cms/collections/faq/documents", body, admin)
          .catch((error: ResponseError) => error.response) as Promise<{
          status: number
          data: Record<string, any>
        }>

      /**
       * Saves the FAQ document through the Admin, live at once.
       *
       * @param id - The document's id.
       * @param body - The columns and areas to save.
       * @returns The response.
       */
      const updateFaq = (id: string, body: Record<string, unknown>) =>
        api.post(
          `/admin/cms/collections/faq/documents/${id}`,
          { ...body, mostra_base_version: null },
          admin
        )

      /**
       * Reads the FAQ through the store, with its questions.
       *
       * @returns The documents the store lists.
       */
      const readFaq = async () =>
        (await api.get("/store/cms/faq?limit=1&fields=title,*questions", store))
          .data.documents

      it("creates the FAQ with its questions, which the store reads when fields ask for them", async () => {
        const created = await createFaq({
          title: "Help",
          questions: [{ mostra_block_type: "tip", text: "Ships in two days" }],
        })

        expect(created.status).toBe(200)
        expect(await readFaq()).toEqual([
          expect.objectContaining({
            title: "Help",
            questions: [
              expect.objectContaining({
                mostra_block_type: "tip",
                text: "Ships in two days",
              }),
            ],
          }),
        ])
      })

      it("refuses a first create without its title and creates no document", async () => {
        const created = await createFaq({
          questions: [{ mostra_block_type: "tip", text: "Ships in two days" }],
        })
        const list = await api.get(
          "/admin/cms/collections/faq/documents?limit=1",
          admin
        )

        expect(created.status).toBe(400)
        expect(created.data.message).toContain("title")
        expect(list.data.count).toBe(0)
      })

      it("keeps the questions on a save of the title alone, and the title on a save of the questions alone", async () => {
        const created = await createFaq({
          title: "Help",
          questions: [{ mostra_block_type: "tip", text: "Ships in two days" }],
        })
        const id = created.data.document.id

        await updateFaq(id, { title: "Questions" })
        const afterTitle = await readFaq()
        await updateFaq(id, {
          questions: [{ mostra_block_type: "tip", text: "Free returns" }],
        })
        const afterQuestions = await readFaq()

        expect(afterTitle).toEqual([
          expect.objectContaining({
            title: "Questions",
            questions: [
              expect.objectContaining({ text: "Ships in two days" }),
            ],
          }),
        ])
        expect(afterQuestions).toEqual([
          expect.objectContaining({
            title: "Questions",
            questions: [expect.objectContaining({ text: "Free returns" })],
          }),
        ])
      })

      it("moves the update time on a save of the questions alone by the same editor", async () => {
        const created = await createFaq({
          title: "Help",
          questions: [{ mostra_block_type: "tip", text: "Ships in two days" }],
        })
        const { id, updated_at } = created.data.document
        const updated = await updateFaq(id, {
          questions: [{ mostra_block_type: "tip", text: "Free returns" }],
        })

        expect(
          new Date(updated.data.document.updated_at).getTime()
        ).toBeGreaterThan(new Date(updated_at).getTime())
      })

      it("answers 400 to a second create", async () => {
        await createFaq({ title: "Help" })
        const second = await createFaq({ title: "Second" })

        expect(second.status).toBe(400)
        expect(second.data.message).toBe(
          "This collection holds one document, which already exists. Edit it instead."
        )
      })
    })
  },
})
