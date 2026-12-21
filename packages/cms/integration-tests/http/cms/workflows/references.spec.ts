import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { deleteCmsDocumentWorkflow } from "../../../../src/workflows/cms/workflows/delete-cms-document"
import { listCmsReferencesWorkflow } from "../../../../src/workflows/cms/workflows/list-cms-references"
import { TEST_CONTENT_MODULE } from "../../../modules/test-content"
import type TestContentModuleService from "../../../modules/test-content/service"

jest.setTimeout(60 * 1000)

/**
 * The references of a document: the live rows of every collection whose relationship points at it, the
 * document itself left out, a tag's posts read through the pivot, and a delete the plugin does not
 * refuse for them.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    let content: TestContentModuleService

    beforeEach(() => {
      content =
        getContainer().resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
    })

    /**
     * Creates a post in the database.
     *
     * @param values - Its values over a title and notes.
     * @returns Its id.
     */
    const createPost = async (
      values: Record<string, unknown> = {}
    ): Promise<string> =>
      (
        await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer", ...values },
        ])
      )[0].id

    it("lists the site settings and the posts pointing at a post, itself left out", async () => {
      const id = await createPost()
      await content.updateTestPosts({ id, related_post_id: id })
      const relatedId = await createPost({ related_post_id: id })
      const [siteSettings] = await content.createTestSiteSettings([
        { featured_post_id: id },
      ])

      const { result } = await listCmsReferencesWorkflow(getContainer()).run({
        input: { collection: "post", id },
      })

      expect(result).toEqual(
        expect.arrayContaining([
          {
            collection: "site_settings",
            field: "featured_post_id",
            id: siteSettings.id,
          },
          { collection: "post", field: "related_post_id", id: relatedId },
        ])
      )
      expect(result).toHaveLength(2)
    })

    it("lists each post that holds a tag once, through the pivot", async () => {
      const [tag, otherTag] = await content.createTestPostTags([
        { name: "Hot" },
        { name: "Cold" },
      ])
      const holderId = await createPost()
      const deletedHolderId = await createPost()
      await createPost()
      await content.updateTestPosts([
        { id: holderId, tags: [tag.id, otherTag.id] },
        { id: deletedHolderId, tags: [tag.id] },
      ])
      await content.softDeleteTestPosts([deletedHolderId])

      const { result } = await listCmsReferencesWorkflow(getContainer()).run({
        input: { collection: "post_tag", id: tag.id },
      })

      expect(result).toEqual([
        { collection: "post", field: "tag_ids", id: holderId },
      ])
    })

    it("leaves a soft-deleted row out of the references", async () => {
      const id = await createPost()
      const relatedId = await createPost({ related_post_id: id })
      await content.softDeleteTestPosts([relatedId])

      const { result } = await listCmsReferencesWorkflow(getContainer()).run({
        input: { collection: "post", id },
      })

      expect(result).toEqual([])
    })

    it("deletes a referenced post as before, the referencing row keeping its id", async () => {
      const id = await createPost()
      const [siteSettings] = await content.createTestSiteSettings([
        { featured_post_id: id },
      ])

      await deleteCmsDocumentWorkflow(getContainer()).run({
        input: { collection: "post", id },
      })
      const [kept] = await content.listTestSiteSettings({ id: siteSettings.id })

      expect(kept.featured_post_id).toBe(id)
    })

    it("refuses the references of a deleted post as not found", async () => {
      const id = await createPost()
      await content.softDeleteTestPosts([id])

      await expect(
        listCmsReferencesWorkflow(getContainer()).run({
          input: { collection: "post", id },
        })
      ).rejects.toMatchObject({ type: "not_found" })
    })
  },
})
