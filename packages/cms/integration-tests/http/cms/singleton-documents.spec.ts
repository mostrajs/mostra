import type { ICachingModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { formatCollectionCacheTag } from "../../../src/lib/cache/format-collection-cache-tag"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { createStoreHeaders } from "../../utils/store"

jest.setTimeout(60 * 1000)

type Headers = { headers: Record<string, string> }

/**
 * The routes of a singleton, the test module's site settings. The store reads none before the first create. The
 * first create and an update pass, and a second create and a delete answer 400. A save needs the required
 * fields of the sections it changes alone. So does the `validate` route, which checks the body over the
 * stored document. A first save stores the defaults of the fields it leaves out. The footer is a singleton with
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
            formatCollectionCacheTag({ key: "TestSiteSettings" }),
            formatCollectionCacheTag({ key: "TestFooter" }),
          ],
        })
    })

    /**
     * Creates the site settings document through the Admin.
     *
     * @param body - The document's columns.
     * @returns The response.
     */
    const createSiteSettings = (body: Record<string, unknown>) =>
      getResponse(
        api.post("/admin/cms/collections/site_settings/documents", body, admin)
      )

    it("answers the store no site settings before the first create", async () => {
      const response = await api.get("/store/cms/site_settings?limit=1", store)

      expect(response.data).toMatchObject({ documents: [], count: 0 })
    })

    it("creates the site settings and saves a change the store reads", async () => {
      const created = await createSiteSettings({ title: "Main" })
      const id = created.data.document.id
      const updated = await api.post(
        `/admin/cms/collections/site_settings/documents/${id}`,
        { announcement: "Free delivery", mostra_base_version: null },
        admin
      )
      const read = await api.get("/store/cms/site_settings?limit=1", store)

      expect(created.status).toBe(200)
      expect(updated.status).toBe(200)
      expect(read.data.documents).toMatchObject([
        { title: "Main", announcement: "Free delivery" },
      ])
    })

    describe("a save of one section", () => {
      /**
       * Saves the site settings document through the Admin.
       *
       * @param id - The document's id.
       * @param body - The columns to save.
       * @returns The response.
       */
      const updateSiteSettings = (id: string, body: Record<string, unknown>) =>
        getResponse(
          api.post(
            `/admin/cms/collections/site_settings/documents/${id}`,
            { ...body, mostra_base_version: null },
            admin
          )
        )

      /**
       * Reads the site settings through the store.
       *
       * @returns The documents the store lists.
       */
      const readSiteSettings = async () =>
        (await api.get("/store/cms/site_settings?limit=1", store)).data
          .documents

      it("creates the document live while the other section misses its required field", async () => {
        const created = await createSiteSettings({ title: "Main" })

        expect(created.status).toBe(200)
        expect(await readSiteSettings()).toEqual([
          expect.objectContaining({ title: "Main", announcement: null }),
        ])
      })

      it("stores the default of a section the first save leaves out", async () => {
        const created = await createSiteSettings({
          announcement: "Free delivery",
        })

        expect(created.status).toBe(200)
        expect(created.data.document).toMatchObject({
          title: "Our shop",
          announcement: "Free delivery",
        })
        expect(await readSiteSettings()).toEqual([
          expect.objectContaining({ title: "Our shop" }),
        ])
      })

      it("keeps a default emptied at the first save empty, at a later save too", async () => {
        const created = await createSiteSettings({ title: null })
        const updated = await updateSiteSettings(created.data.document.id, {
          announcement: "Free delivery",
        })

        expect(created.status).toBe(200)
        expect(created.data.document.title).toBeNull()
        expect(updated.status).toBe(200)
        expect(await readSiteSettings()).toEqual([
          expect.objectContaining({
            title: null,
            announcement: "Free delivery",
          }),
        ])
      })

      it("refuses the section with its required field sent empty, at the first save and at a later one", async () => {
        const first = await createSiteSettings({ announcement: null })
        const empty = await readSiteSettings()
        const created = await createSiteSettings({ title: "Main" })
        const later = await updateSiteSettings(created.data.document.id, {
          announcement: "",
        })

        expect(first.status).toBe(400)
        expect(first.data.message).toBe("announcement: Required")
        expect(empty).toEqual([])
        expect(later.status).toBe(400)
        expect(later.data.message).toBe("announcement: Required")
      })

      it("writes nothing when one of two changed sections is refused", async () => {
        const created = await createSiteSettings({ title: "Main" })
        const updated = await updateSiteSettings(created.data.document.id, {
          title: "Changed",
          announcement: null,
        })

        expect(updated.status).toBe(400)
        expect(updated.data.message).toBe("announcement: Required")
        expect(await readSiteSettings()).toEqual([
          expect.objectContaining({ title: "Main" }),
        ])
      })

      it("keeps both saves when two editors save a section each", async () => {
        const created = await createSiteSettings({ title: "Main" })
        const id = created.data.document.id

        const announcement = await updateSiteSettings(id, {
          announcement: "Free delivery",
        })
        const title = await updateSiteSettings(id, { title: "Changed" })

        expect([announcement.status, title.status]).toEqual([200, 200])
        expect(await readSiteSettings()).toEqual([
          expect.objectContaining({
            title: "Changed",
            announcement: "Free delivery",
          }),
        ])
      })

      it("refuses a title by the rule that reads the other section, until that section is saved", async () => {
        const created = await createSiteSettings({ title: "Main" })
        const id = created.data.document.id

        const refused = await updateSiteSettings(id, { title: "Featured" })
        await updateSiteSettings(id, { announcement: "Free delivery" })
        const saved = await updateSiteSettings(id, { title: "Featured" })

        expect(refused.status).toBe(400)
        expect(refused.data.message).toBe("title: Write the announcement first")
        expect(saved.status).toBe(200)
      })

      it("answers from the validate route what the save of the section would", async () => {
        const created = await createSiteSettings({ title: "Main" })
        const id = created.data.document.id

        /**
         * Validates a body of the edited site settings.
         *
         * @param body - The columns, as a form of one section sends them.
         * @returns The errors.
         */
        const validateSiteSettings = async (body: Record<string, unknown>) =>
          (
            await api.post(
              `/admin/cms/collections/site_settings/validate?id=${id}`,
              body,
              admin
            )
          ).data.errors

        const otherSection = await validateSiteSettings({ title: "Changed" })
        const brokenRule = await validateSiteSettings({ title: "Featured" })
        await updateSiteSettings(id, { announcement: "Free delivery" })
        const passingRule = await validateSiteSettings({ title: "Featured" })

        expect(otherSection).toEqual([])
        expect(brokenRule).toEqual([
          { path: "title", message: "Write the announcement first" },
        ])
        expect(passingRule).toEqual([])
      })

      it("answers from the validate route no error of another section before the first save", async () => {
        const validated = await api.post(
          "/admin/cms/collections/site_settings/validate",
          { title: "Main" },
          admin
        )

        expect(validated.data.errors).toEqual([])
      })

      it("refuses a first save that leaves out the required field of the section it changes, as the validate route does", async () => {
        const body = { featured_post_id: null }
        const validated = await api.post(
          "/admin/cms/collections/site_settings/validate",
          body,
          admin
        )
        const created = await createSiteSettings(body)

        expect(validated.data.errors).toEqual([
          { path: "announcement", message: "Required" },
        ])
        expect(created.status).toBe(400)
        expect(created.data.message).toBe("announcement: Required")
        expect(await readSiteSettings()).toEqual([])
      })
    })

    it("answers 400 to a second create", async () => {
      await createSiteSettings({ title: "Main" })
      const second = await createSiteSettings({ title: "Second" })

      expect(second.status).toBe(400)
      expect(second.data.message).toBe(
        "This collection holds one document, which already exists. Edit it instead."
      )
    })

    it("answers 400 to a delete", async () => {
      const created = await createSiteSettings({ title: "Main" })
      const response = await getResponse(
        api.delete(
          `/admin/cms/collections/site_settings/documents/${created.data.document.id}`,
          admin
        )
      )

      expect(response.status).toBe(400)
      expect(response.data.message).toBe(
        "This collection holds one document, which cannot be deleted. Edit it instead."
      )
    })

    describe("a singleton with areas, the footer", () => {
      /**
       * Creates the footer document through the Admin.
       *
       * @param body - The document's columns and areas.
       * @returns The response.
       */
      const createFooter = (body: Record<string, unknown>) =>
        getResponse(
          api.post("/admin/cms/collections/footer/documents", body, admin)
        )

      /**
       * Saves the footer document through the Admin, live at once.
       *
       * @param id - The document's id.
       * @param body - The columns and areas to save.
       * @returns The response.
       */
      const updateFooter = (id: string, body: Record<string, unknown>) =>
        api.post(
          `/admin/cms/collections/footer/documents/${id}`,
          { ...body, mostra_base_version: null },
          admin
        )

      /**
       * Reads the footer through the store, with its columns.
       *
       * @returns The documents the store lists.
       */
      const readFooter = async () =>
        (
          await api.get(
            "/store/cms/footer?limit=1&fields=title,*columns",
            store
          )
        ).data.documents

      it("creates the footer with its columns, which the store reads when fields ask for them", async () => {
        const created = await createFooter({
          title: "Help",
          columns: [{ mostra_block_type: "card", title: "Ships in two days" }],
        })

        expect(created.status).toBe(200)
        expect(await readFooter()).toEqual([
          expect.objectContaining({
            title: "Help",
            columns: [
              expect.objectContaining({
                mostra_block_type: "card",
                title: "Ships in two days",
              }),
            ],
          }),
        ])
      })

      it("refuses a first create without its title and creates no document", async () => {
        const created = await createFooter({
          columns: [{ mostra_block_type: "card", title: "Ships in two days" }],
        })
        const list = await api.get(
          "/admin/cms/collections/footer/documents?limit=1",
          admin
        )

        expect(created.status).toBe(400)
        expect(created.data.message).toContain("title")
        expect(list.data.count).toBe(0)
      })

      it("keeps the columns on a save of the title alone, and the title on a save of the columns alone", async () => {
        const created = await createFooter({
          title: "Help",
          columns: [{ mostra_block_type: "card", title: "Ships in two days" }],
        })
        const id = created.data.document.id

        await updateFooter(id, { title: "Questions" })
        const afterTitle = await readFooter()
        await updateFooter(id, {
          columns: [{ mostra_block_type: "card", title: "Free returns" }],
        })
        const afterColumns = await readFooter()

        expect(afterTitle).toEqual([
          expect.objectContaining({
            title: "Questions",
            columns: [expect.objectContaining({ title: "Ships in two days" })],
          }),
        ])
        expect(afterColumns).toEqual([
          expect.objectContaining({
            title: "Questions",
            columns: [expect.objectContaining({ title: "Free returns" })],
          }),
        ])
      })

      it("moves the update time on a save of the columns alone by the same editor", async () => {
        const created = await createFooter({
          title: "Help",
          columns: [{ mostra_block_type: "card", title: "Ships in two days" }],
        })
        const { id, updated_at } = created.data.document
        const updated = await updateFooter(id, {
          columns: [{ mostra_block_type: "card", title: "Free returns" }],
        })

        expect(
          new Date(updated.data.document.updated_at).getTime()
        ).toBeGreaterThan(new Date(updated_at).getTime())
      })

      it("answers 400 to a second create", async () => {
        await createFooter({ title: "Help" })
        const second = await createFooter({ title: "Second" })

        expect(second.status).toBe(400)
        expect(second.data.message).toBe(
          "This collection holds one document, which already exists. Edit it instead."
        )
      })
    })
  },
})
