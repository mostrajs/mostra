import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { CMS_MODULE } from ".."
import { buildTestConfig } from "../../../lib/__tests__/fixtures"
import { MostraCmsVersion } from "../models"
import type CmsModuleService from "../service"
import type { CreateCmsVersionInput } from "../service"
import { DocumentStatus } from "../../../lib/collection"
import { DocumentUpdateAction } from "../../../lib/document"

jest.setTimeout(60 * 1000)

/**
 * Builds a draft version of one post.
 *
 * @param overrides - The keys to change.
 * @returns The version's input.
 */
const buildVersion = (
  overrides: Partial<CreateCmsVersionInput> = {}
): CreateCmsVersionInput => ({
  collection: "post",
  document_id: "tpost_1",
  locale: null,
  snapshot: { title: "Soup" },
  status: DocumentStatus.DRAFT,
  changed_fields: [],
  change_type: DocumentUpdateAction.SAVE,
  created_by: "user_1",
  ...overrides,
})

/**
 * `createNextCmsVersion` on the CMS module's own table: numbers, the single `latest` version of each stream
 * of a document, and the unique indexes under two calls at once and per stream.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:modules`.
 */
moduleIntegrationTestRunner<CmsModuleService>({
  moduleName: CMS_MODULE,
  moduleModels: [MostraCmsVersion],
  // The module's loader builds the registry at start, and stops it without a config.
  moduleOptions: { config: buildTestConfig() },
  resolve: "./src/modules/cms",
  testSuite: ({ service }) => {
    /**
     * Lists the versions of a document's stream, oldest first.
     *
     * @param documentId - The document's id.
     * @param locale - The stream, the base one by default.
     * @returns Each version's number and whether it is the latest.
     */
    const listVersions = async (
      documentId = "tpost_1",
      locale: string | null = null
    ) =>
      (
        await service.listMostraCmsVersions(
          { collection: "post", document_id: documentId, locale },
          { order: { version: "ASC" } }
        )
      ).map(({ version, latest }) => ({ version, latest }))

    describe("createNextCmsVersion", () => {
      it("numbers a document's versions from 1 and keeps the newest one latest", async () => {
        await service.createNextCmsVersion(buildVersion())
        const second = await service.createNextCmsVersion(
          buildVersion({ changed_fields: ["title"] })
        )

        expect(second).toMatchObject({
          version: 2,
          latest: true,
          changed_fields: ["title"],
          draft_fields: [],
        })
        expect(await listVersions()).toEqual([
          { version: 1, latest: false },
          { version: 2, latest: true },
        ])
      })

      it("numbers each document apart", async () => {
        await service.createNextCmsVersion(buildVersion())
        const other = await service.createNextCmsVersion(
          buildVersion({ document_id: "tpost_2" })
        )

        expect(other).toMatchObject({ version: 1, latest: true })
        expect(await listVersions()).toEqual([{ version: 1, latest: true }])
      })

      it("keeps one latest version and distinct numbers under two calls at once", async () => {
        await service.createNextCmsVersion(buildVersion())

        const results = await Promise.allSettled([
          service.createNextCmsVersion(
            buildVersion({ snapshot: { title: "A" } })
          ),
          service.createNextCmsVersion(
            buildVersion({ snapshot: { title: "B" } })
          ),
        ])
        const versions = await listVersions()
        const numbers = versions.map(({ version }) => version)

        // Whether the second call is refused depends on whether the two overlap in the database.
        expect(results.some(({ status }) => status === "fulfilled")).toBe(true)
        expect(versions.filter(({ latest }) => latest)).toHaveLength(1)
        expect(new Set(numbers).size).toBe(numbers.length)
        expect(versions.at(-1)).toMatchObject({ latest: true })
      })

      it("numbers a version after the highest one, when latest was moved back", async () => {
        const first = await service.createNextCmsVersion(buildVersion())
        const second = await service.createNextCmsVersion(buildVersion())
        // One at a time, as the unique index refuses two latest versions even for a moment.
        await service.updateMostraCmsVersions({ id: second.id, latest: false })
        await service.updateMostraCmsVersions({ id: first.id, latest: true })

        const third = await service.createNextCmsVersion(buildVersion())

        expect(third).toMatchObject({ version: 3, latest: true })
        expect(await listVersions()).toEqual([
          { version: 1, latest: false },
          { version: 2, latest: false },
          { version: 3, latest: true },
        ])
      })

      it("numbers each stream apart and keeps a latest version in each", async () => {
        await service.createNextCmsVersion(buildVersion())
        await service.createNextCmsVersion(buildVersion())
        await service.createNextCmsVersion(buildVersion({ locale: "de-DE" }))
        await service.createNextCmsVersion(buildVersion({ locale: "pl-PL" }))
        const german = await service.createNextCmsVersion(
          buildVersion({ locale: "de-DE" })
        )

        expect(german).toMatchObject({
          locale: "de-DE",
          version: 2,
          latest: true,
        })
        expect(await listVersions()).toEqual([
          { version: 1, latest: false },
          { version: 2, latest: true },
        ])
        expect(await listVersions("tpost_1", "de-DE")).toEqual([
          { version: 1, latest: false },
          { version: 2, latest: true },
        ])
        expect(await listVersions("tpost_1", "pl-PL")).toEqual([
          { version: 1, latest: true },
        ])
      })

      it.each([null, "de-DE"])(
        "refuses a second latest version in the stream %p",
        async (locale) => {
          await service.createNextCmsVersion(buildVersion({ locale }))

          await expect(
            service.createMostraCmsVersions({
              ...buildVersion({ locale }),
              version: 5,
              latest: true,
            })
          ).rejects.toThrow()
        }
      )

      it.each([null, "de-DE"])(
        "refuses a number given twice in the stream %p",
        async (locale) => {
          await service.createNextCmsVersion(buildVersion({ locale }))

          await expect(
            service.createMostraCmsVersions({
              ...buildVersion({ locale }),
              version: 1,
              latest: false,
            })
          ).rejects.toThrow()
        }
      )

      it("never gives the number of a deleted version again", async () => {
        await service.createNextCmsVersion(buildVersion())
        const second = await service.createNextCmsVersion(buildVersion())
        await service.softDeleteMostraCmsVersions([second.id])

        const third = await service.createNextCmsVersion(buildVersion())

        expect(third.version).toBe(3)
      })
    })
  },
})
