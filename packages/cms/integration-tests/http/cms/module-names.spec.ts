import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { CMS_MODULE } from "../../../src/modules/cms"
import type CmsModuleService from "../../../src/modules/cms/service"
import { createCmsDocumentWorkflow } from "../../../src/workflows/cms/workflows/create-cms-document"
import { TEST_CMS_MODULE } from "../../modules/test-cms"
import type TestCmsModuleService from "../../modules/test-cms/service"

jest.setTimeout(60 * 1000)

/**
 * The names the plugin's module takes in a project: its versions in Query under the table's name, and its
 * key beside a module of the project's own under `cms`.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    describe("the CMS module's names", () => {
      it("reads a document's version through Query as mostra_cms_version", async () => {
        const { result } = await createCmsDocumentWorkflow(getContainer()).run({
          input: {
            collection: "recipe",
            actor_id: "user_1",
            document: { title: "Soup", notes: "Simmer" },
          },
        })

        const { data } = await getContainer()
          .resolve(ContainerRegistrationKeys.QUERY)
          .graph({
            entity: "mostra_cms_version",
            fields: ["collection", "version", "latest"],
            filters: { document_id: result.document.id },
          })

        expect(data).toEqual([
          expect.objectContaining({
            collection: "recipe",
            version: 1,
            latest: true,
          }),
        ])
      })

      it("runs beside a module of the project's own under the key cms", async () => {
        const container = getContainer()

        expect(
          await container
            .resolve<TestCmsModuleService>(TEST_CMS_MODULE)
            .getOwner()
        ).toBe("project")
        expect(
          container.resolve<CmsModuleService>(CMS_MODULE).getConfig()
        ).toBeDefined()
      })
    })
  },
})
