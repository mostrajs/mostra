import type { ITranslationModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import {
  batchTranslationsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { CMS_MODULE } from "../../../../src/modules/cms"
import type CmsModuleService from "../../../../src/modules/cms/service"
import { getCmsDocumentLocaleWorkflow } from "../../../../src/workflows/cms/workflows/get-cms-document-locale"
import { publishCmsDocumentLocaleWorkflow } from "../../../../src/workflows/cms/workflows/publish-cms-document-locale"
import { unpublishCmsDocumentLocaleWorkflow } from "../../../../src/workflows/cms/workflows/unpublish-cms-document-locale"
import { updateCmsDocumentLocaleWorkflow } from "../../../../src/workflows/cms/workflows/update-cms-document-locale"
import { createAdminHeaders } from "../../../utils/admin"

jest.setTimeout(60 * 1000)

/** The options of an admin's request: its auth header. */
type AdminHeaders = Awaited<ReturnType<typeof createAdminHeaders>>

/**
 * The workflows of a language against the real app: the language's code as Medusa spells it, each
 * language's stream apart, a draft's first version compared with the live translations, a collection
 * without drafts, which reads and writes the live translations and records no version, **Publish** by
 * field over an edit made in Medusa's screen, **Unpublish** keeping a waiting draft, and a failed write of
 * translations recording no version.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let admin: AdminHeaders

    beforeEach(async () => {
      admin = await createAdminHeaders(getContainer())

      const [store] = await getContainer()
        .resolve(Modules.STORE)
        .listStores({}, { select: ["id"] })

      await updateStoresWorkflow(getContainer()).run({
        input: {
          selector: { id: store.id },
          update: {
            supported_locales: [
              { locale_code: "de-DE" },
              { locale_code: "fr-FR" },
            ],
          },
        },
      })
    })

    it("reads a tag's live translation in a collection without drafts, the locale in any case", async () => {
      const { document } = (
        await api.post(
          "/admin/cms/collections/post_tag/documents",
          { name: "Soup", description: "Hot" },
          admin
        )
      ).data
      await batchTranslationsWorkflow(getContainer()).run({
        input: {
          create: [
            {
              reference_id: document.id,
              reference: "test_post_tag",
              locale_code: "de-DE",
              translations: { name: "Suppe" },
            },
          ],
          update: [],
          delete: [],
        },
      })

      const { result } = await getCmsDocumentLocaleWorkflow(getContainer()).run(
        {
          input: { collection: "post_tag", id: document.id, locale: "DE-de" },
        }
      )

      expect(result).toEqual({
        locale: "de-DE",
        translations: { [document.id]: { name: "Suppe" } },
        latest_version: null,
        published: true,
      })
    })

    /**
     * Creates a post with one card grid, as its version 1.
     *
     * @returns The post's id and the grid's.
     */
    const createPost = async () => {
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

      return {
        id: document.id as string,
        gridId: document.sections[0].id as string,
      }
    }

    /**
     * Saves a language's translations of a post through the workflow.
     *
     * @param id - The post's id.
     * @param locale - The language.
     * @param translations - The translations, keyed by row id.
     * @param baseVersion - The language's version the save starts from.
     * @returns The workflow's run.
     */
    const saveLocale = (
      id: string,
      locale: string,
      translations: Record<string, Record<string, unknown>>,
      baseVersion: number | null = null
    ) =>
      updateCmsDocumentLocaleWorkflow(getContainer()).run({
        input: {
          collection: "post",
          id,
          actor_id: "user_1",
          locale,
          translations,
          base_version: baseVersion,
        },
      })

    /**
     * Lists the versions of a post's stream in one language.
     *
     * @param id - The post's id.
     * @param locale - The language.
     * @returns The versions, oldest first.
     */
    const listVersions = (id: string, locale: string) =>
      getContainer()
        .resolve<CmsModuleService>(CMS_MODULE)
        .listMostraCmsVersions(
          { collection: "post", document_id: id, locale },
          { order: { version: "ASC" } }
        )

    it("saves two languages at once, each in its own stream", async () => {
      const post = await createPost()

      await Promise.all([
        saveLocale(post.id, "de-DE", { [post.id]: { title: "Eintopf" } }),
        saveLocale(post.id, "fr-FR", { [post.id]: { title: "Ragoût" } }),
      ])

      expect(await listVersions(post.id, "de-DE")).toMatchObject([
        { version: 1, latest: true },
      ])
      expect(await listVersions(post.id, "fr-FR")).toMatchObject([
        { version: 1, latest: true },
      ])
    })

    it("refuses a second save from the same version of one language", async () => {
      const post = await createPost()
      await saveLocale(post.id, "de-DE", { [post.id]: { title: "Eintopf" } })

      await expect(
        saveLocale(post.id, "de-DE", { [post.id]: { title: "Suppe" } })
      ).rejects.toMatchObject({ type: "not_allowed" })
    })

    it("compares a draft's first version with the live translations, and its next one with it", async () => {
      const post = await createPost()
      await batchTranslationsWorkflow(getContainer()).run({
        input: {
          create: [
            {
              reference_id: post.id,
              reference: "test_post",
              locale_code: "de-DE",
              translations: { title: "Eintopf" },
            },
          ],
          update: [],
          delete: [],
        },
      })

      await saveLocale(post.id, "de-DE", {
        [post.id]: { title: "Eintopf" },
        [post.gridId]: { title: "Hacken" },
      })
      await saveLocale(post.id, "de-DE", { [post.id]: { title: "Suppe" } }, 1)

      expect(await listVersions(post.id, "de-DE")).toMatchObject([
        {
          version: 1,
          changed_fields: [`${post.gridId}.title`],
          draft_fields: [`${post.gridId}.title`],
        },
        {
          version: 2,
          changed_fields: [`${post.id}.title`],
          draft_fields: [`${post.gridId}.title`, `${post.id}.title`],
        },
      ])
    })

    it("writes a tag's translation live in a collection without drafts, and records no version", async () => {
      const { document } = (
        await api.post(
          "/admin/cms/collections/post_tag/documents",
          { name: "Soup", description: "Hot" },
          admin
        )
      ).data

      const { result } = await updateCmsDocumentLocaleWorkflow(
        getContainer()
      ).run({
        input: {
          collection: "post_tag",
          id: document.id,
          actor_id: "user_1",
          locale: "de-DE",
          translations: { [document.id]: { name: "Suppe" } },
        },
      })

      expect(result).toEqual({
        locale: "de-DE",
        translations: { [document.id]: { name: "Suppe" } },
        latest_version: null,
        published: true,
      })
    })

    /**
     * Writes a German translation of a row through Medusa's workflow, as its Admin screen does.
     *
     * @param id - The row's id.
     * @param reference - Its entity in snake case.
     * @param translations - Its translated fields.
     */
    const writeGerman = async (
      id: string,
      reference: string,
      translations: Record<string, string>
    ) => {
      await batchTranslationsWorkflow(getContainer()).run({
        input: {
          create: [
            { reference_id: id, reference, locale_code: "de-DE", translations },
          ],
          update: [],
          delete: [],
        },
      })
    }

    /**
     * Reads the German translation of a row.
     *
     * @param id - The row's id.
     * @returns Its translated fields, or `undefined` without a translation.
     */
    const readGerman = async (id: string) => {
      const { result } = await getCmsDocumentLocaleWorkflow(getContainer()).run(
        {
          input: { collection: "post", id, locale: "de-DE" },
        }
      )

      return result.translations[id]
    }

    it("publishes the fields the draft changed and keeps an edit made in Medusa's screen in the others", async () => {
      const post = await createPost()
      await saveLocale(post.id, "de-DE", { [post.id]: { title: "Eintopf" } })
      await writeGerman(post.gridId, "test_card_grid", { title: "Aus Medusa" })

      await publishCmsDocumentLocaleWorkflow(getContainer()).run({
        input: {
          collection: "post",
          id: post.id,
          actor_id: "user_1",
          locale: "de-DE",
          base_version: 1,
        },
      })
      const { result } = await getCmsDocumentLocaleWorkflow(getContainer()).run(
        {
          input: { collection: "post", id: post.id, locale: "de-DE" },
        }
      )

      expect(result.translations).toEqual({
        [post.id]: { title: "Eintopf" },
        [post.gridId]: { title: "Aus Medusa" },
      })
      expect(result.latest_version).toMatchObject({
        version: 2,
        status: "published",
      })
    })

    it("starts a new draft with the save after a publish", async () => {
      const post = await createPost()
      await saveLocale(post.id, "de-DE", { [post.id]: { title: "Eintopf" } })
      await publishCmsDocumentLocaleWorkflow(getContainer()).run({
        input: {
          collection: "post",
          id: post.id,
          actor_id: "user_1",
          locale: "de-DE",
          base_version: 1,
        },
      })

      await saveLocale(
        post.id,
        "de-DE",
        { [post.gridId]: { title: "Hacken" } },
        2
      )

      expect((await listVersions(post.id, "de-DE"))[2]).toMatchObject({
        version: 3,
        draft_fields: [`${post.gridId}.title`],
      })
    })

    it("keeps a waiting draft's fields over the live ones at Unpublish, and publishes them all again", async () => {
      const post = await createPost()
      await writeGerman(post.id, "test_post", { title: "Live" })
      await writeGerman(post.gridId, "test_card_grid", { title: "Aus Medusa" })
      await saveLocale(post.id, "de-DE", { [post.id]: { title: "Entwurf" } })

      const { result } = await unpublishCmsDocumentLocaleWorkflow(
        getContainer()
      ).run({
        input: {
          collection: "post",
          id: post.id,
          actor_id: "user_1",
          locale: "de-DE",
          base_version: 1,
        },
      })

      expect(result).toMatchObject({
        translations: {
          [post.id]: { title: "Entwurf" },
          [post.gridId]: { title: "Aus Medusa" },
        },
        published: false,
      })
      expect(await readGerman(post.id)).toEqual({ title: "Entwurf" })

      await publishCmsDocumentLocaleWorkflow(getContainer()).run({
        input: {
          collection: "post",
          id: post.id,
          actor_id: "user_1",
          locale: "de-DE",
          base_version: 2,
        },
      })
      const { result: republished } = await getCmsDocumentLocaleWorkflow(
        getContainer()
      ).run({ input: { collection: "post", id: post.id, locale: "de-DE" } })

      expect(republished).toMatchObject({
        translations: {
          [post.id]: { title: "Entwurf" },
          [post.gridId]: { title: "Aus Medusa" },
        },
        published: true,
      })
    })

    it("records no version when the write of the translations fails at Publish", async () => {
      const post = await createPost()
      await saveLocale(post.id, "de-DE", { [post.id]: { title: "Eintopf" } })
      const translation = getContainer().resolve<ITranslationModuleService>(
        Modules.TRANSLATION
      )
      const failedCreate = jest
        .spyOn(translation, "createTranslations")
        .mockRejectedValueOnce(new Error("The database is down"))

      try {
        await expect(
          publishCmsDocumentLocaleWorkflow(getContainer()).run({
            input: {
              collection: "post",
              id: post.id,
              actor_id: "user_1",
              locale: "de-DE",
              base_version: 1,
            },
          })
        ).rejects.toMatchObject({ message: "The database is down" })
      } finally {
        failedCreate.mockRestore()
      }

      expect(await listVersions(post.id, "de-DE")).toMatchObject([
        { version: 1, status: "draft", latest: true },
      ])
      expect(
        await translation.listTranslations({ reference_id: post.id })
      ).toEqual([])
    })
  },
})
