import { Modules } from "@medusajs/framework/utils"
import {
  batchTranslationsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { CMS_MODULE } from "../../../src/modules/cms"
import type CmsModuleService from "../../../src/modules/cms/service"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"

jest.setTimeout(60 * 1000)

/** The options of an admin's request: its auth header. */
type AdminHeaders = Awaited<ReturnType<typeof createAdminHeaders>>

/** A translation's fields, keyed by the id of the row translated. */
type TranslationInput = {
  id: string
  reference: string
  translations: Record<string, string>
}

/**
 * `GET /admin/cms/collections/:collection/documents/:id?locale=`, the history of a language, and
 * `POST` of a language's translations: the state of one language of a document, from the live
 * translations or the language's draft, a language's draft saved, and the locales and translations
 * refused.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let admin: AdminHeaders

    /**
     * Sets the store's locales.
     *
     * @param codes - The locale codes.
     */
    const setStoreLocales = async (codes: string[]) => {
      const [store] = await getContainer()
        .resolve(Modules.STORE)
        .listStores({}, { select: ["id"] })

      await updateStoresWorkflow(getContainer()).run({
        input: {
          selector: { id: store.id },
          update: {
            supported_locales: codes.map((locale_code) => ({ locale_code })),
          },
        },
      })
    }

    /**
     * Writes German translations through Medusa's workflow, as its Admin screen does.
     *
     * @param inputs - Each row's id, its entity in snake case and its translated fields.
     */
    const writeTranslations = async (inputs: TranslationInput[]) => {
      const create = inputs.map(({ id, reference, translations }) => ({
        reference_id: id,
        reference,
        locale_code: "de-DE",
        translations,
      }))

      await batchTranslationsWorkflow(getContainer()).run({
        input: { create, update: [], delete: [] },
      })
    }

    /**
     * Records a German draft version of a post, as a save of the language will.
     *
     * @param id - The post's id.
     * @param snapshot - The German translations, keyed by row id.
     */
    const recordGermanDraft = async (
      id: string,
      snapshot: Record<string, Record<string, string>>
    ) => {
      await getContainer()
        .resolve<CmsModuleService>(CMS_MODULE)
        .createCmsVersion({
          collection: "post",
          document_id: id,
          locale: "de-DE",
          snapshot,
          status: "draft",
          changed_fields: [],
          change_type: "save",
          created_by: null,
        })
    }

    /**
     * Creates a post with a card grid holding a card, as its version 1.
     *
     * @returns The post's id and the ids of its blocks.
     */
    const createPost = async () => {
      const { document } = (
        await api.post(
          "/admin/cms/collections/post/documents",
          {
            title: "Bean stew",
            notes: "Simmer",
            sections: [
              {
                mostra_block_type: "card_grid",
                title: "Chop",
                items: [{ mostra_block_type: "card", title: "Sharp" }],
              },
            ],
          },
          admin
        )
      ).data
      const [grid] = document.sections

      return {
        id: document.id as string,
        gridId: grid.id as string,
        cardId: grid.items[0].id as string,
      }
    }

    /**
     * Reads a post in a language, answering a refused read's response too.
     *
     * @param id - The post's id.
     * @param locale - The language.
     * @returns The response.
     */
    const readLocale = (id: string, locale: string) =>
      getResponse(
        api.get(
          `/admin/cms/collections/post/documents/${id}?locale=${locale}`,
          admin
        )
      )

    beforeEach(async () => {
      admin = await createAdminHeaders(getContainer())
      await setStoreLocales(["en-US", "de-DE"])
    })

    describe("GET a document in a language", () => {
      it("answers the live translations of the document and its blocks when the language has no draft", async () => {
        const post = await createPost()
        await writeTranslations([
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Bohneneintopf" },
          },
          {
            id: post.cardId,
            reference: "test_card",
            translations: { title: "Scharf" },
          },
        ])

        const response = await readLocale(post.id, "de-de")

        expect(response.status).toBe(200)
        expect(response.data).toEqual({
          locale: "de-DE",
          translations: {
            [post.id]: { title: "Bohneneintopf" },
            [post.cardId]: { title: "Scharf" },
          },
          latest_version: null,
          published: true,
        })
      })

      it("answers no translation for a language nobody translated", async () => {
        const post = await createPost()

        const response = await readLocale(post.id, "de-DE")

        expect(response.data).toMatchObject({
          translations: {},
          latest_version: null,
          published: false,
        })
      })

      it("answers the language's latest draft and its version", async () => {
        const post = await createPost()
        await writeTranslations([
          {
            id: post.id,
            reference: "test_post",
            translations: { title: "Bohneneintopf" },
          },
        ])
        await recordGermanDraft(post.id, {
          [post.id]: { title: "Bohnensuppe" },
        })

        const response = await readLocale(post.id, "de-DE")

        expect(response.data).toMatchObject({
          translations: { [post.id]: { title: "Bohnensuppe" } },
          latest_version: { version: 1, status: "draft" },
          published: true,
        })
      })

      it.each([
        [
          "the base language",
          "en-US",
          '"en-US" is the base language. Its values are the document\'s own, so they have no translation.',
        ],
        [
          "a locale outside the store",
          "fr-FR",
          '"fr-FR" is not one of the store\'s locales. Add it in Settings → Store to translate into it.',
        ],
      ])("refuses %s", async (_case, locale, message) => {
        const post = await createPost()

        const response = await readLocale(post.id, locale)

        expect(response.status).toBe(400)
        expect(response.data.message).toBe(message)
      })

      it("answers 404 for an unknown document", async () => {
        const response = await readLocale("tpost_unknown", "de-DE")

        expect(response.status).toBe(404)
      })

      it("answers the document as before without a locale", async () => {
        const post = await createPost()

        const response = await getResponse(
          api.get(`/admin/cms/collections/post/documents/${post.id}`, admin)
        )

        expect(response.data.document).toMatchObject({
          id: post.id,
          title: "Bean stew",
        })
        expect(response.data.latest_version).toMatchObject({ version: 1 })
      })
    })

    describe("POST a language", () => {
      /**
       * Saves German translations of a post, answering a refused save's response too.
       *
       * @param id - The post's id.
       * @param body - What the save sends besides the language.
       * @returns The response.
       */
      const saveGerman = (id: string, body: Record<string, unknown>) =>
        getResponse(
          api.post(
            `/admin/cms/collections/post/documents/${id}`,
            { mostra_locale: "de-DE", mostra_base_version: null, ...body },
            admin
          )
        )

      it("records a German draft, answers the new state and writes nothing live", async () => {
        const post = await createPost()

        const response = await saveGerman(post.id, {
          mostra_translations: {
            [post.id]: { title: "Bohneneintopf" },
            [post.cardId]: { title: "Scharf" },
          },
        })

        expect(response.status).toBe(200)
        expect(response.data).toMatchObject({
          locale: "de-DE",
          translations: {
            [post.id]: { title: "Bohneneintopf" },
            [post.cardId]: { title: "Scharf" },
          },
          latest_version: { version: 1, status: "draft" },
          published: false,
        })
      })

      it("keeps what a later save leaves out", async () => {
        const post = await createPost()
        await saveGerman(post.id, {
          mostra_translations: { [post.id]: { title: "Bohneneintopf" } },
        })

        const response = await saveGerman(post.id, {
          mostra_base_version: 1,
          mostra_translations: { [post.cardId]: { title: "Scharf" } },
        })

        expect(response.data.translations).toEqual({
          [post.id]: { title: "Bohneneintopf" },
          [post.cardId]: { title: "Scharf" },
        })
        expect(response.data.latest_version).toMatchObject({ version: 2 })
      })

      it.each([
        [
          "a row that is not the document's",
          (_id: string) => ({ tpost_unknown: { title: "Weg" } }),
          "mostra_translations.tpost_unknown",
        ],
        [
          "a field that cannot be translated",
          (id: string) => ({ [id]: { notes: "Köcheln" } }),
          `mostra_translations.{id}.notes`,
        ],
        [
          "a value its field refuses",
          (id: string) => ({ [id]: { title: 42 } }),
          `mostra_translations.{id}.title`,
        ],
        [
          "a value the host's rule of a save refuses",
          (id: string) => ({ [id]: { title: "Ab" } }),
          `mostra_translations.{id}.title: Use at least 3 characters`,
        ],
      ])("refuses %s", async (_case, buildTranslations, path) => {
        const post = await createPost()

        const response = await saveGerman(post.id, {
          mostra_translations: buildTranslations(post.id),
        })

        expect(response.status).toBe(400)
        expect(response.data.message).toContain(path.replace("{id}", post.id))
      })

      it("refuses a save from a German version that is no longer the latest", async () => {
        const post = await createPost()
        await saveGerman(post.id, {
          mostra_translations: { [post.id]: { title: "Bohneneintopf" } },
        })

        const response = await saveGerman(post.id, {
          mostra_translations: { [post.id]: { title: "Bohnensuppe" } },
        })

        expect(response.status).toBe(400)
      })

      it("refuses the base language", async () => {
        const post = await createPost()

        const response = await saveGerman(post.id, {
          mostra_locale: "en-US",
          mostra_translations: { [post.id]: { title: "Bean soup" } },
        })

        expect(response.status).toBe(400)
      })

      it("refuses a body without its translations", async () => {
        const post = await createPost()

        const response = await saveGerman(post.id, {})

        expect(response.status).toBe(400)
      })
    })

    describe("GET the history of a language", () => {
      it("lists a language's versions apart from the base's", async () => {
        const post = await createPost()
        await recordGermanDraft(post.id, {
          [post.id]: { title: "Bohnensuppe" },
        })
        const versionsUrl = `/admin/cms/collections/post/documents/${post.id}/versions`

        const base = (await api.get(versionsUrl, admin)).data
        const german = (await api.get(`${versionsUrl}?locale=de-de`, admin))
          .data

        expect(base.count).toBe(1)
        expect(base.versions[0]).toMatchObject({ version: 1, locale: null })
        expect(german.count).toBe(1)
        expect(german.versions[0]).toMatchObject({
          version: 1,
          locale: "de-DE",
        })
      })

      it("lists nothing for a language with no version", async () => {
        const post = await createPost()

        const german = (
          await api.get(
            `/admin/cms/collections/post/documents/${post.id}/versions?locale=de-DE`,
            admin
          )
        ).data

        expect(german).toMatchObject({ versions: [], count: 0 })
      })

      it("refuses the base language", async () => {
        const post = await createPost()

        const response = await getResponse(
          api.get(
            `/admin/cms/collections/post/documents/${post.id}/versions?locale=en-us`,
            admin
          )
        )

        expect(response.status).toBe(400)
        expect(response.data.message).toBe(
          '"en-US" is the base language. Its values are the document\'s own, so they have no translation.'
        )
      })
    })
  },
})
