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
 * The routes of a singleton, the test module's settings. The store reads none before the first create. The
 * first create and an update pass, and a second create and a delete answer 400. A save needs the required
 * fields of the sections it changes alone. So does the `validate` route, which checks the body over the
 * stored document. A first save stores the defaults of the fields it leaves out. The FAQ is a singleton with
 * areas. It is created with its blocks, keeps what a save leaves out, and refuses a first create without its
 * required title.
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

    describe("a save of one section", () => {
      /**
       * Saves the settings document through the Admin.
       *
       * @param id - The document's id.
       * @param body - The columns to save.
       * @returns The response.
       */
      const updateSettings = (id: string, body: Record<string, unknown>) =>
        api
          .post(
            `/admin/cms/collections/settings/documents/${id}`,
            { ...body, mostra_base_version: null },
            admin
          )
          .catch((error: ResponseError) => error.response) as Promise<{
          status: number
          data: Record<string, any>
        }>

      /**
       * Reads the settings through the store.
       *
       * @returns The documents the store lists.
       */
      const readSettings = async () =>
        (await api.get("/store/cms/settings?limit=1", store)).data.documents

      it("creates the document live while the other section misses its required field", async () => {
        const created = await createSettings({ title: "Main" })

        expect(created.status).toBe(200)
        expect(await readSettings()).toEqual([
          expect.objectContaining({ title: "Main", featured_note: null }),
        ])
      })

      it("stores the default of a section the first save leaves out", async () => {
        const created = await createSettings({ featured_note: "Free delivery" })

        expect(created.status).toBe(200)
        expect(created.data.document).toMatchObject({
          title: "Our shop",
          featured_note: "Free delivery",
        })
        expect(await readSettings()).toEqual([
          expect.objectContaining({ title: "Our shop" }),
        ])
      })

      it("keeps a default emptied at the first save empty, at a later save too", async () => {
        const created = await createSettings({ title: null })
        const updated = await updateSettings(created.data.document.id, {
          featured_note: "Free delivery",
        })

        expect(created.status).toBe(200)
        expect(created.data.document.title).toBeNull()
        expect(updated.status).toBe(200)
        expect(await readSettings()).toEqual([
          expect.objectContaining({
            title: null,
            featured_note: "Free delivery",
          }),
        ])
      })

      it("refuses the section with its required field sent empty, at the first save and at a later one", async () => {
        const first = await createSettings({ featured_note: null })
        const empty = await readSettings()
        const created = await createSettings({ title: "Main" })
        const later = await updateSettings(created.data.document.id, {
          featured_note: "",
        })

        expect(first.status).toBe(400)
        expect(first.data.message).toBe("featured_note: Required")
        expect(empty).toEqual([])
        expect(later.status).toBe(400)
        expect(later.data.message).toBe("featured_note: Required")
      })

      it("writes nothing when one of two changed sections is refused", async () => {
        const created = await createSettings({ title: "Main" })
        const updated = await updateSettings(created.data.document.id, {
          title: "Changed",
          featured_note: null,
        })

        expect(updated.status).toBe(400)
        expect(updated.data.message).toBe("featured_note: Required")
        expect(await readSettings()).toEqual([
          expect.objectContaining({ title: "Main" }),
        ])
      })

      it("keeps both saves when two editors save a section each", async () => {
        const created = await createSettings({ title: "Main" })
        const id = created.data.document.id

        const note = await updateSettings(id, {
          featured_note: "Free delivery",
        })
        const title = await updateSettings(id, { title: "Changed" })

        expect([note.status, title.status]).toEqual([200, 200])
        expect(await readSettings()).toEqual([
          expect.objectContaining({
            title: "Changed",
            featured_note: "Free delivery",
          }),
        ])
      })

      it("refuses a title by the rule that reads the other section, until that section is saved", async () => {
        const created = await createSettings({ title: "Main" })
        const id = created.data.document.id

        const refused = await updateSettings(id, { title: "Featured" })
        await updateSettings(id, { featured_note: "Free delivery" })
        const saved = await updateSettings(id, { title: "Featured" })

        expect(refused.status).toBe(400)
        expect(refused.data.message).toBe(
          "title: Write the featured note first"
        )
        expect(saved.status).toBe(200)
      })

      it("answers from the validate route what the save of the section would", async () => {
        const created = await createSettings({ title: "Main" })
        const id = created.data.document.id

        /**
         * Validates a body of the edited settings.
         *
         * @param body - The columns, as a form of one section sends them.
         * @returns The errors.
         */
        const validateSettings = async (body: Record<string, unknown>) =>
          (
            await api.post(
              `/admin/cms/collections/settings/validate?id=${id}`,
              body,
              admin
            )
          ).data.errors

        const otherSection = await validateSettings({ title: "Changed" })
        const brokenRule = await validateSettings({ title: "Featured" })
        await updateSettings(id, { featured_note: "Free delivery" })
        const passingRule = await validateSettings({ title: "Featured" })

        expect(otherSection).toEqual([])
        expect(brokenRule).toEqual([
          { path: "title", message: "Write the featured note first" },
        ])
        expect(passingRule).toEqual([])
      })

      it("answers from the validate route no error of another section before the first save", async () => {
        const validated = await api.post(
          "/admin/cms/collections/settings/validate",
          { title: "Main" },
          admin
        )

        expect(validated.data.errors).toEqual([])
      })

      it("refuses a first save that leaves out the required field of the section it changes, as the validate route does", async () => {
        const body = { featured_recipe_id: null }
        const validated = await api.post(
          "/admin/cms/collections/settings/validate",
          body,
          admin
        )
        const created = await createSettings(body)

        expect(validated.data.errors).toEqual([
          { path: "featured_note", message: "Required" },
        ])
        expect(created.status).toBe(400)
        expect(created.data.message).toBe("featured_note: Required")
        expect(await readSettings()).toEqual([])
      })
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
            questions: [expect.objectContaining({ text: "Ships in two days" })],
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
