import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { createPostWithGrid } from "../../utils/posts"
import { createStoreHeaders, updateStoreLocales } from "../../utils/store"
import {
  createGermanTranslations,
  updateTranslationSettings,
} from "../../utils/translations"

jest.setTimeout(60 * 1000)

/** The options of an admin's request: its auth header. */
type AdminHeaders = Awaited<ReturnType<typeof createAdminHeaders>>

/** The options of a store's request: its publishable key. */
type StoreHeaders = Awaited<ReturnType<typeof createStoreHeaders>>

/**
 * `POST .../publish` and `.../unpublish` with `mostra_locale`, and the base kept apart from languages: a
 * language's draft published by field and taken off the store again, the store's cached reads after both,
 * a language published before the base, a language the store no longer lists, the translations of the
 * rows a write of the base removes deleted with them, and a language's version refused by **Restore**.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let admin: AdminHeaders
    let store: StoreHeaders

    /**
     * Lists the ids of the rows that have a translation in any language.
     *
     * @param ids - The rows' ids.
     * @returns The ids of the rows still translated.
     */
    const listTranslatedRowIds = async (ids: string[]) => {
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({
          entity: "translation",
          fields: ["reference_id"],
          filters: { reference_id: ids },
        })

      return (data as { reference_id: string }[]).map(
        ({ reference_id }) => reference_id
      )
    }

    /**
     * Creates a post with a card grid holding a card, and publishes it as its version 2.
     *
     * @returns The post's id and the ids of its blocks.
     */
    const createPublishedPost = async () => {
      const post = await createPostWithGrid(api, admin)

      await api.post(
        `/admin/cms/collections/post/documents/${post.id}/publish`,
        { mostra_base_version: 1 },
        admin
      )

      return post
    }

    /**
     * Calls a route of a post's German stream, answering a refused call's response too.
     *
     * @param id - The post's id.
     * @param action - The route under the document, or `""` for a save.
     * @param body - What the call sends besides the language.
     * @returns The response.
     */
    const updateGerman = (
      id: string,
      action: "" | "publish" | "unpublish",
      body: Record<string, unknown>
    ) =>
      getResponse(
        api.post(
          `/admin/cms/collections/post/documents/${id}${action ? `/${action}` : ""}`,
          { mostra_locale: "de-DE", ...body },
          admin
        )
      )

    /**
     * Reads a post's title through the store in German.
     *
     * @param id - The post's id.
     * @returns The title the store answers.
     */
    const fetchGermanTitle = async (id: string) =>
      (await api.get(`/store/cms/post/${id}?locale=de-DE`, store)).data.document
        .title

    /**
     * Creates a tag, whose collection has no drafts, and calls a route of its German stream.
     *
     * @param action - The route under the document.
     * @returns The response.
     */
    const updateGermanTag = async (action: "publish" | "unpublish") => {
      const { document } = (
        await api.post(
          "/admin/cms/collections/post_tag/documents",
          { name: "Soup", description: "Hot" },
          admin
        )
      ).data

      return getResponse(
        api.post(
          `/admin/cms/collections/post_tag/documents/${document.id}/${action}`,
          { mostra_locale: "de-DE", mostra_base_version: null },
          admin
        )
      )
    }

    beforeEach(async () => {
      admin = await createAdminHeaders(getContainer())
      store = await createStoreHeaders(getContainer())

      await updateStoreLocales(getContainer(), ["en-US", "de-DE"])
    })

    describe("POST publish of a language", () => {
      it("publishes a German draft, which the store then answers", async () => {
        const post = await createPublishedPost()
        await updateGerman(post.id, "", {
          mostra_base_version: null,
          mostra_translations: { [post.id]: { title: "Bohneneintopf" } },
        })

        const response = await updateGerman(post.id, "publish", {
          mostra_base_version: 1,
        })

        expect(response.status).toBe(200)
        expect(response.data).toMatchObject({
          translations: { [post.id]: { title: "Bohneneintopf" } },
          latest_version: { version: 2, status: "published" },
          published: true,
        })
        expect(await fetchGermanTitle(post.id)).toBe("Bohneneintopf")
      })

      it("answers the published value after the store cached the live one", async () => {
        const post = await createPublishedPost()
        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Alt" },
          },
        ])
        expect(await fetchGermanTitle(post.id)).toBe("Alt")
        await updateGerman(post.id, "", {
          mostra_base_version: null,
          mostra_translations: { [post.id]: { title: "Neu" } },
        })

        await updateGerman(post.id, "publish", { mostra_base_version: 1 })

        expect(await fetchGermanTitle(post.id)).toBe("Neu")
      })

      it("publishes a language before the base, which the store shows once the base is published", async () => {
        const { document } = (
          await api.post(
            "/admin/cms/collections/post/documents",
            { title: "Bean stew", notes: "Simmer" },
            admin
          )
        ).data
        await updateGerman(document.id, "", {
          mostra_base_version: null,
          mostra_translations: { [document.id]: { title: "Eintopf" } },
        })

        const response = await updateGerman(document.id, "publish", {
          mostra_base_version: 1,
        })
        const before = await getResponse(
          api.get(`/store/cms/post/${document.id}?locale=de-DE`, store)
        )
        await api.post(
          `/admin/cms/collections/post/documents/${document.id}/publish`,
          { mostra_base_version: 1 },
          admin
        )

        expect(response.status).toBe(200)
        expect(before.status).toBe(404)
        expect(await fetchGermanTitle(document.id)).toBe("Eintopf")
      })

      it("refuses a language with no draft", async () => {
        const post = await createPublishedPost()

        const response = await updateGerman(post.id, "publish", {
          mostra_base_version: null,
        })

        expect(response.status).toBe(400)
      })

      it("refuses a stale mostra_base_version", async () => {
        const post = await createPublishedPost()
        await updateGerman(post.id, "", {
          mostra_base_version: null,
          mostra_translations: { [post.id]: { title: "Bohneneintopf" } },
        })

        const response = await updateGerman(post.id, "publish", {
          mostra_base_version: null,
        })

        expect(response.status).toBe(400)
      })

      it("refuses a collection without drafts", async () => {
        const response = await updateGermanTag("publish")

        expect(response.status).toBe(400)
        expect(response.data.message).toMatch(/Drafts and versions are off/)
      })
    })

    describe("POST unpublish of a language", () => {
      it("takes German off the store and keeps the translations in a draft", async () => {
        const post = await createPublishedPost()
        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Bohneneintopf" },
          },
        ])
        // The store caches the German read, which Unpublish must clear.
        expect(await fetchGermanTitle(post.id)).toBe("Bohneneintopf")

        const response = await updateGerman(post.id, "unpublish", {
          mostra_base_version: null,
        })

        expect(response.status).toBe(200)
        expect(response.data).toMatchObject({
          translations: { [post.id]: { title: "Bohneneintopf" } },
          latest_version: {
            version: 1,
            status: "draft",
            change_type: "unpublish",
          },
          published: false,
        })
        expect(await fetchGermanTitle(post.id)).toBe("Bean stew")
        expect(await listTranslatedRowIds([post.id])).toEqual([])
      })

      it("refuses a language with nothing live", async () => {
        const post = await createPublishedPost()

        const response = await updateGerman(post.id, "unpublish", {
          mostra_base_version: null,
        })

        expect(response.status).toBe(400)
      })

      it("refuses to erase the translation of a model turned off in Medusa's settings", async () => {
        const post = await createPublishedPost()
        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Eintopf" },
          },
          {
            id: post.gridId,
            reference: "test_card_grid",
            translations: { title: "Hacken" },
          },
        ])
        await updateTranslationSettings(getContainer(), "test_card_grid", {
          is_active: false,
        })

        try {
          const response = await updateGerman(post.id, "unpublish", {
            mostra_base_version: null,
          })

          expect(response.status).toBe(400)
          expect(response.data.message).toBe(
            "Settings > Translations hides fields this change would erase: test_card_grid (title). Show them there first."
          )
          expect(await listTranslatedRowIds([post.id, post.gridId])).toEqual(
            expect.arrayContaining([post.id, post.gridId])
          )
        } finally {
          await updateTranslationSettings(getContainer(), "test_card_grid", {
            is_active: true,
          })
        }
      })

      it("refuses a collection without drafts", async () => {
        const response = await updateGermanTag("unpublish")

        expect(response.status).toBe(400)
        expect(response.data.message).toMatch(/Drafts and versions are off/)
      })
    })

    describe("a language the store no longer lists", () => {
      it("keeps its translations in the store and no longer offers it in the Admin", async () => {
        const post = await createPublishedPost()
        await updateGerman(post.id, "", {
          mostra_base_version: null,
          mostra_translations: { [post.id]: { title: "Eintopf" } },
        })
        await updateGerman(post.id, "publish", { mostra_base_version: 1 })

        await updateStoreLocales(getContainer(), ["en-US"])
        const adminRead = await getResponse(
          api.get(
            `/admin/cms/collections/post/documents/${post.id}?locale=de-DE`,
            admin
          )
        )

        expect(await fetchGermanTitle(post.id)).toBe("Eintopf")
        expect(await listTranslatedRowIds([post.id])).toEqual([post.id])
        expect(adminRead.status).toBe(400)
      })
    })

    describe("the base kept apart from languages", () => {
      it("deletes the translations of a block removed at Publish, its blocks' with it, and keeps the rest", async () => {
        const post = await createPublishedPost()
        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Eintopf" },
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
        ])
        await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { sections: [], mostra_base_version: 2 },
          admin
        )

        await api.post(
          `/admin/cms/collections/post/documents/${post.id}/publish`,
          { mostra_base_version: 3 },
          admin
        )

        expect(
          await listTranslatedRowIds([post.id, post.gridId, post.cardId])
        ).toEqual([post.id])
      })

      it("deletes the translations of a block a save removes from a document never published", async () => {
        const { document } = (
          await api.post(
            "/admin/cms/collections/post/documents",
            {
              title: "Bean stew",
              notes: "Simmer",
              sections: [
                { mostra_block_type: "card_grid", title: "Chop", items: [] },
              ],
            },
            admin
          )
        ).data
        const gridId = document.sections[0].id as string
        await createGermanTranslations(getContainer(), [
          {
            id: gridId,
            reference: "test_card_grid",
            translations: { title: "Hacken" },
          },
        ])

        await api.post(
          `/admin/cms/collections/post/documents/${document.id}`,
          { sections: [], mostra_base_version: 1 },
          admin
        )

        expect(await listTranslatedRowIds([gridId])).toEqual([])
      })

      it("deletes the translations of every row of a deleted document", async () => {
        const post = await createPublishedPost()
        await createGermanTranslations(getContainer(), [
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Eintopf" },
          },
          {
            id: post.cardId,
            reference: "test_card",
            translations: { title: "Scharf" },
          },
        ])

        await api.delete(
          `/admin/cms/collections/post/documents/${post.id}`,
          admin
        )

        expect(await listTranslatedRowIds([post.id, post.cardId])).toEqual([])
      })

      it("deletes the translations of a block a save removes in a collection without drafts", async () => {
        const { document } = (
          await api.post(
            "/admin/cms/collections/footer/documents",
            {
              title: "Help",
              columns: [{ mostra_block_type: "card", title: "Ships fast" }],
            },
            admin
          )
        ).data
        const cardId = document.columns[0].id as string
        await createGermanTranslations(getContainer(), [
          {
            id: cardId,
            reference: "test_card",
            translations: { title: "Schnell" },
          },
        ])

        await api.post(
          `/admin/cms/collections/footer/documents/${document.id}`,
          { columns: [], mostra_base_version: null },
          admin
        )

        expect(await listTranslatedRowIds([cardId])).toEqual([])
      })

      it("refuses to restore a German version as the base", async () => {
        const post = await createPublishedPost()
        await updateGerman(post.id, "", {
          mostra_base_version: null,
          mostra_translations: { [post.id]: { title: "Bohneneintopf" } },
        })
        const german = (
          await api.get(
            `/admin/cms/collections/post/documents/${post.id}/versions?locale=de-DE`,
            admin
          )
        ).data.versions[0]

        const response = await getResponse(
          api.post(
            `/admin/cms/collections/post/documents/${post.id}/versions/${german.id}/restore`,
            { mostra_base_version: 2 },
            admin
          )
        )

        expect(response.status).toBe(400)
      })
    })
  },
})
