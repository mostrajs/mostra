import type { IEventBusModuleService, Message } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createCmsDocumentWorkflow } from "../../../../src/workflows/cms/workflows/create-cms-document"
import { updateCmsDocumentWorkflow } from "../../../../src/workflows/cms/workflows/update-cms-document"
import { deleteCmsDocumentWorkflow } from "../../../../src/workflows/cms/workflows/delete-cms-document"
import { TEST_CONTENT_MODULE } from "../../../modules/test-content"
import type TestContentModuleService from "../../../modules/test-content/service"

jest.setTimeout(60 * 1000)

/**
 * The writes of a singleton, the test module's site settings. The first create passes. A second create and a
 * delete are refused with nothing written and no event emitted. A host's code that calls a workflow meets the
 * same check by section as the routes.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    let emit: jest.SpyInstance

    beforeEach(() => {
      emit = jest.spyOn(
        getContainer().resolve<IEventBusModuleService>(Modules.EVENT_BUS),
        "emit"
      )
    })

    afterEach(() => {
      emit.mockRestore()
    })

    /**
     * Lists the names of the CMS events emitted since the spy was last cleared.
     *
     * @returns The event names.
     */
    const listCmsEventNames = () =>
      emit.mock.calls
        .flatMap(([messages]: [Message | Message[]]) =>
          Array.isArray(messages) ? messages : [messages]
        )
        .map(({ name }) => name)
        .filter((name) => name.startsWith("cms.document."))

    /**
     * Creates the site settings document through its workflow.
     *
     * @param title - The document's title.
     * @returns The workflow's run.
     */
    const createSiteSettings = (title: string) =>
      createCmsDocumentWorkflow(getContainer()).run({
        input: {
          collection: "site_settings",
          actor_id: "user_1",
          document: { title },
        },
      })

    /**
     * Lists the live site settings documents.
     *
     * @returns Their titles.
     */
    const listSiteSettingsTitles = async () => {
      const [documents] = await getContainer()
        .resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
        .listAndCountTestSiteSettings()

      return documents.map(({ title }) => title)
    }

    it("creates the first site settings document", async () => {
      const { result } = await createSiteSettings("Main")

      expect(result.document).toMatchObject({
        title: "Main",
        mostra_status: "published",
      })
      expect(await listSiteSettingsTitles()).toEqual(["Main"])
    })

    it("refuses a first create whose section misses its required field, writing nothing", async () => {
      await expect(
        createCmsDocumentWorkflow(getContainer()).run({
          input: {
            collection: "site_settings",
            actor_id: "user_1",
            document: { title: "Main", announcement: null },
          },
        })
      ).rejects.toMatchObject({
        type: "invalid_data",
        message: "announcement: Required",
      })
      expect(await listSiteSettingsTitles()).toEqual([])
      expect(listCmsEventNames()).toEqual([])
    })

    it("updates one section while the other misses its required field", async () => {
      const { result } = await createSiteSettings("Main")
      const updated = await updateCmsDocumentWorkflow(getContainer()).run({
        input: {
          collection: "site_settings",
          id: result.document.id,
          actor_id: "user_1",
          document: { title: "Changed" },
        },
      })

      expect(updated.result.document).toMatchObject({
        title: "Changed",
        announcement: null,
      })
    })

    it("refuses a second site settings document, writing nothing", async () => {
      await createSiteSettings("Main")
      emit.mockClear()

      await expect(createSiteSettings("Second")).rejects.toMatchObject({
        type: "not_allowed",
      })
      expect(await listSiteSettingsTitles()).toEqual(["Main"])
      expect(listCmsEventNames()).toEqual([])
    })

    it("refuses to delete the site settings document, keeping it", async () => {
      const { result } = await createSiteSettings("Main")
      emit.mockClear()

      await expect(
        deleteCmsDocumentWorkflow(getContainer()).run({
          input: { collection: "site_settings", id: result.document.id },
        })
      ).rejects.toMatchObject({ type: "not_allowed" })
      expect(await listSiteSettingsTitles()).toEqual(["Main"])
      expect(listCmsEventNames()).toEqual([])
    })
  },
})
