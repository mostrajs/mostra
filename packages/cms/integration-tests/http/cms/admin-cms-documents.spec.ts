import type {
  IFileModuleService,
  IUserModuleService,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  transform,
} from "@medusajs/framework/workflows-sdk"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { CMS_MODULE } from "../../../src/modules/cms"
import type CmsModuleService from "../../../src/modules/cms/service"
import { validateCmsTakenValueWorkflow } from "../../../src/workflows/cms/workflows/validate-cms-taken-value"
import { deleteCmsDocumentContentStep } from "../../../src/workflows/cms/steps/delete-cms-document-content"
import { getCmsDocumentStep } from "../../../src/workflows/cms/steps/get-cms-document"
import { prepareCmsDeleteStep } from "../../../src/workflows/cms/steps/prepare-cms-delete"
import { prepareCmsWriteStep } from "../../../src/workflows/cms/steps/prepare-cms-write"
import { updateCmsDocumentContentStep } from "../../../src/workflows/cms/steps/update-cms-document-content"
import { createCmsDocumentWorkflow } from "../../../src/workflows/cms/workflows/create-cms-document"
import { listCmsDocumentsWorkflow } from "../../../src/workflows/cms/workflows/list-cms-documents"
import { publishCmsDocumentWorkflow } from "../../../src/workflows/cms/workflows/publish-cms-document"
import { unpublishCmsDocumentWorkflow } from "../../../src/workflows/cms/workflows/unpublish-cms-document"
import { updateCmsDocumentWorkflow } from "../../../src/workflows/cms/workflows/update-cms-document"
import { TEST_CONTENT_MODULE } from "../../modules/test-content"
import type TestContentModuleService from "../../modules/test-content/service"
import { createAdminHeaders } from "../../utils/admin"
import { getResponse } from "../../utils/get-response"
import { DocumentStatus, DocumentUpdateAction } from "../../../src/lib"

jest.setTimeout(60 * 1000)

/** A step that always fails, so the steps before it are compensated. */
const failStep = createStep("test-fail-after-delete", async () => {
  throw new Error("Stop after the delete")
})

/**
 * Deletes a post as `delete-cms-document` does, then fails, so the delete's compensation restores it.
 */
const deleteThenFailWorkflow = createWorkflow(
  "test-delete-cms-post-then-fail",
  (input: { id: string }) => {
    getCmsDocumentStep({ collection: "post", id: input.id })
    const write = prepareCmsDeleteStep({ collection: "post", id: input.id })

    deleteCmsDocumentContentStep({
      collection: "post",
      id: input.id,
      delete: write.delete,
    })
    failStep()
  }
)

/**
 * Saves a post's body as `update-cms-document` writes it, then fails, so the content step's
 * compensation writes the stored values back.
 */
const updateThenFailWorkflow = createWorkflow(
  "test-update-cms-post-then-fail",
  (input: { id: string; body: Record<string, unknown> }) => {
    const stored = getCmsDocumentStep({ collection: "post", id: input.id })
    const document = transform({ input }, (data) => ({
      field_values: { body: data.input.body },
      areas: {},
      mostra_updated_by: "user_test",
    }))
    const write = prepareCmsWriteStep({
      collection: "post",
      document,
      stored,
    })

    updateCmsDocumentContentStep({
      collection: "post",
      update: write.update,
      stored,
    })
    failStep()
  }
)

/**
 * Builds a rich text document of one paragraph.
 *
 * @param text - The paragraph's text.
 * @param format - The text's format bits, bold as 1.
 * @returns The document.
 */
const buildRichText = (text: string, format = 0) => ({
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text, format }] },
    ],
  },
})

/** An image with text's body. */
const HOT = buildRichText("Hot")

/**
 * The Admin's routes of documents, on the posts, with the workflows they run:
 * - `GET .../documents`: the page of documents, its search, status filter, field filters and order.
 * - `POST .../documents`: a created draft with its slug, its defaults and authorship, and the 400 and 422 a
 *   body can get.
 * - `GET` and `POST .../documents/:id`: a document read and saved, a column left out kept, and the edited
 *   document's own slug not taken.
 * - `POST .../publish` and `.../unpublish`: a draft published once its fields required at publish are filled,
 *   then unpublished.
 * - `DELETE .../documents/:id`: a document deleted and its slug freed.
 * - `GET .../taken-values`: the check the Admin runs while a unique value is typed.
 * - `POST .../validate`: the check without a write the Admin runs while the editor types.
 * - Blocks in an area created, reordered, removed and replaced through those routes.
 * - Rich text saved, read, refused, validated and restored.
 * - The compensation of `deleteCmsDocumentContentStep` and `updateCmsDocumentContentStep`, in workflows that
 *   fail after them.
 * - The 404 and 401 around them.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let content: TestContentModuleService

    beforeEach(async () => {
      content =
        getContainer().resolve<TestContentModuleService>(TEST_CONTENT_MODULE)

      // Created one by one, so each is updated after the one before.
      await content.createTestPosts([
        {
          title: "Tomato soup",
          notes: "Simmer",
          mostra_status: DocumentStatus.PUBLISHED,
        },
      ])
      await content.createTestPosts([{ title: "Apple pie", notes: "Bake" }])
      await content.createTestPosts([{ title: "Pea soup", notes: "Boil" }])
    })

    describe("listCmsDocumentsWorkflow", () => {
      it("leaves a soft-deleted post out of the page and the count", async () => {
        const [removed] = await content.createTestPosts([
          { title: "Gone", notes: "Gone" },
        ])

        await content.softDeleteTestPosts([removed.id])

        const { result } = await listCmsDocumentsWorkflow(getContainer()).run({
          input: { collection: "post", limit: 20, offset: 0 },
        })

        expect(result.count).toBe(3)
        expect(result.documents.map(({ id }) => id)).not.toContain(removed.id)
      })
    })

    describe("GET /admin/cms/collections/:collection/documents", () => {
      it("returns the first page, newest edits first, without areas", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/documents",
          headers
        )

        expect(response.status).toBe(200)
        expect(response.data).toMatchObject({ count: 3, limit: 20, offset: 0 })
        expect(
          response.data.documents.map(({ title }: { title: string }) => title)
        ).toEqual(["Pea soup", "Apple pie", "Tomato soup"])
        expect(response.data.documents[0]).toMatchObject({
          mostra_status: DocumentStatus.DRAFT,
        })
        expect(response.data.documents[0]).not.toHaveProperty("sections")
      })

      it("pages with limit and offset", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/documents?limit=1&offset=1",
          headers
        )

        expect(response.data).toMatchObject({ count: 3, limit: 1, offset: 1 })
        expect(response.data.documents).toHaveLength(1)
        expect(response.data.documents[0].title).toBe("Apple pie")
      })

      it("searches the searchable columns with q", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/documents?q=soup",
          headers
        )

        expect(response.data.count).toBe(2)
        expect(
          response.data.documents.map(({ title }: { title: string }) => title)
        ).toEqual(expect.arrayContaining(["Tomato soup", "Pea soup"]))
      })

      it.each([
        ["published", ["Tomato soup"]],
        ["draft", ["Pea soup", "Apple pie"]],
      ])("filters by status %s", async (status, titles) => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          `/admin/cms/collections/post/documents?mostra_status=${status}`,
          headers
        )

        expect(
          response.data.documents.map(({ title }: { title: string }) => title)
        ).toEqual(titles)
      })

      it("filters by a project's own status apart from the plugin's", async () => {
        const [soup] = await content.listTestPosts({ title: "Tomato soup" })
        await content.updateTestPosts({
          id: soup.id,
          status: DocumentStatus.DRAFT,
        })
        const headers = await createAdminHeaders(getContainer())
        const own = await api.get(
          "/admin/cms/collections/post/documents?filters[status]=draft",
          headers
        )
        const both = await api.get(
          "/admin/cms/collections/post/documents?filters[status]=draft&mostra_status=draft",
          headers
        )

        expect(own.data.documents).toEqual([
          expect.objectContaining({
            title: "Tomato soup",
            status: DocumentStatus.DRAFT,
            mostra_status: DocumentStatus.PUBLISHED,
          }),
        ])
        expect(both.data.documents).toEqual([])
      })

      it("reads the documents of the ids it is given, one or several", async () => {
        const headers = await createAdminHeaders(getContainer())
        const [soup, pie] = (
          await api.get("/admin/cms/collections/post/documents", headers)
        ).data.documents
        const several = await api.get(
          `/admin/cms/collections/post/documents?id[]=${soup.id}&id[]=${pie.id}`,
          headers
        )
        const one = await api.get(
          `/admin/cms/collections/post/documents?id=${pie.id}`,
          headers
        )

        expect(
          several.data.documents.map(({ id }: { id: string }) => id).sort()
        ).toEqual([soup.id, pie.id].sort())
        expect(several.data.count).toBe(2)
        expect(one.data.documents.map(({ id }: { id: string }) => id)).toEqual([
          pie.id,
        ])
      })

      it("reads no document for an id none has", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/documents?id=tpost_missing",
          headers
        )

        expect(response.data).toMatchObject({ documents: [], count: 0 })
      })

      describe("filters", () => {
        /**
         * Gives the posts values to filter by: both soups featured, the pea soup wide and related to the
         * tomato soup, the apple pie standard and not featured.
         *
         * @returns The id of each post, by its title.
         */
        const seedFilterValues = async (): Promise<Record<string, string>> => {
          const posts = await content.listTestPosts({})
          const ids = Object.fromEntries(
            posts.map(({ title, id }) => [title as string, id])
          )

          await content.updateTestPosts({
            id: ids["Tomato soup"],
            featured: true,
            layout: "standard",
          })
          await content.updateTestPosts({
            id: ids["Pea soup"],
            featured: true,
            layout: "wide",
            related_post_id: ids["Tomato soup"],
          })
          await content.updateTestPosts({
            id: ids["Apple pie"],
            featured: false,
            layout: "standard",
          })

          return ids
        }

        /**
         * Lists the posts a query matches, by title in order.
         *
         * @param query - The query string.
         * @returns The titles, sorted.
         */
        const listTitles = async (query: string): Promise<string[]> => {
          const headers = await createAdminHeaders(getContainer())
          const response = await api.get(
            `/admin/cms/collections/post/documents?${query}`,
            headers
          )

          return response.data.documents
            .map(({ title }: { title: string }) => title)
            .sort()
        }

        it.each([
          ["a boolean", "filters[featured]=true", ["Pea soup", "Tomato soup"]],
          [
            "a select's one value",
            "filters[layout]=standard",
            ["Apple pie", "Tomato soup"],
          ],
          [
            "a select's two values",
            "filters[layout][]=standard&filters[layout][]=wide",
            ["Apple pie", "Pea soup", "Tomato soup"],
          ],
          [
            "two fields at once",
            "filters[featured]=true&filters[layout]=standard",
            ["Tomato soup"],
          ],
        ])("filters by %s", async (_name, query, titles) => {
          await seedFilterValues()

          expect(await listTitles(query)).toEqual(titles)
        })

        it("filters by a relationship's id", async () => {
          const ids = await seedFilterValues()

          expect(
            await listTitles(`filters[related_post_id]=${ids["Tomato soup"]}`)
          ).toEqual(["Pea soup"])
        })

        it.each([
          ["a field of another kind", "filters[title]=Soup"],
          ["a field the collection does not have", "filters[nope]=standard"],
          ["a boolean that is no boolean", "filters[featured]=maybe"],
        ])("answers 400 to %s", async (_name, query) => {
          const headers = await createAdminHeaders(getContainer())
          const { response } = await api
            .get(`/admin/cms/collections/post/documents?${query}`, headers)
            .catch((error: { response: unknown }) => error)

          expect(response.status).toBe(400)
          expect(response.data.type).toBe("invalid_data")
        })
      })

      it("orders by a scalar column", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/documents?order=title",
          headers
        )

        expect(
          response.data.documents.map(({ title }: { title: string }) => title)
        ).toEqual(["Apple pie", "Pea soup", "Tomato soup"])
      })

      it.each([
        ["an order by a json column", "order=extra"],
        ["an unknown status", "mostra_status=archived"],
        ["an unknown parameter", "fields=id"],
        ["a limit over 100", "limit=101"],
      ])("answers 400 to %s", async (_name, query) => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .get(`/admin/cms/collections/post/documents?${query}`, headers)
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
      })

      it("answers 404 for an unknown collection", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .get("/admin/cms/collections/nope/documents", headers)
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
        expect(response.data.message).toBe('Collection "nope" was not found')
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .get("/admin/cms/collections/post/documents")
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("POST /admin/cms/collections/:collection/documents", () => {
      it("creates a draft with its slug filled and the admin as author", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          "/admin/cms/collections/post/documents",
          { title: "Żurek z jajkiem", notes: "Simmer" },
          headers
        )

        expect(response.status).toBe(200)
        expect(response.data.document).toMatchObject({
          id: expect.stringMatching(/^tpost_/),
          title: "Żurek z jajkiem",
          slug: "zurek-z-jajkiem",
          mostra_status: DocumentStatus.DRAFT,
          mostra_created_by: expect.stringMatching(/^user_/),
        })
        expect(response.data.document.mostra_updated_by).toBe(
          response.data.document.mostra_created_by
        )
      })

      it("stores the config's default of a field left out, false for a switch, and null for any other", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          "/admin/cms/collections/post/documents",
          { title: "Bean stew", notes: "Simmer" },
          headers
        )
        const [stored] = await content.listTestPosts({ title: "Bean stew" })

        expect(response.status).toBe(200)
        expect(stored).toMatchObject({
          layout: "standard",
          featured: false,
          reading_time: null,
          related_post_id: null,
        })
      })

      it("answers 400 to an empty value of a column that is not nullable, at a create and an edit", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())

        /**
         * Sends a body and returns the response, an error's too.
         *
         * @param path - What follows the address of the documents.
         * @param body - The columns.
         * @returns The response.
         */
        const sendPost = (path: string, body: Record<string, unknown>) =>
          getResponse(
            api.post(
              `/admin/cms/collections/post/documents${path}`,
              body,
              headers
            )
          )

        const created = await sendPost("", {
          notes: "Simmer",
          layout: null,
        })
        const updated = await sendPost(`/${post.id}`, { layout: null })

        expect([created.status, updated.status]).toEqual([400, 400])
        expect(created.data.message).toBe("layout: Required")
        expect(updated.data.message).toBe("layout: Required")
      })

      it("gives a second document of the same title the next free slug", async () => {
        const headers = await createAdminHeaders(getContainer())
        const body = { title: "Bean stew", notes: "Simmer" }

        await api.post("/admin/cms/collections/post/documents", body, headers)
        const response = await api.post(
          "/admin/cms/collections/post/documents",
          body,
          headers
        )

        expect(response.data.document.slug).toBe("bean-stew-2")
      })

      it("answers 422 to a slug a live document holds", async () => {
        await content.createTestPosts([{ slug: "soup", notes: "Simmer" }])
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            { slug: "soup", notes: "Boil" },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(422)
        expect(response.data.message).toBe(
          'slug: "soup" is used by another document'
        )
      })

      it("takes the slug of a soft-deleted document", async () => {
        const [removed] = await content.createTestPosts([
          { slug: "soup", notes: "Simmer" },
        ])
        await content.softDeleteTestPosts([removed.id])
        const headers = await createAdminHeaders(getContainer())

        const response = await api.post(
          "/admin/cms/collections/post/documents",
          { slug: "soup", notes: "Boil" },
          headers
        )

        expect(response.data.document.slug).toBe("soup")
      })

      it("answers 400 with the message of a field's validation schema", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            { title: "ab", notes: "Simmer" },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message).toBe("title: Use at least 3 characters")
      })

      it("answers 400 at the field to a control character, not a server error, and writes nothing", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            {
              title: "Soup\u0000",
              notes: "Simmer",
              sections: [
                { mostra_block_type: "card_grid", title: "Chop\u0000" },
              ],
            },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message.split("\n")).toEqual(
          expect.arrayContaining([
            "title: Remove the control characters from this text",
            "sections.0.title: Remove the control characters from this text",
          ])
        )

        const [, count] = await content.listAndCountTestPosts()

        expect(count).toBe(3)
      })

      it("answers 400 with a line per problem of the body", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            { reading_time: "four", mostra_status: DocumentStatus.PUBLISHED },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message.split("\n")).toEqual(
          expect.arrayContaining([
            "mostra_status: Unknown field",
            expect.stringMatching(/^reading_time: /),
            "notes: Required",
          ])
        )
      })

      it("answers 404 for an unknown collection", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post("/admin/cms/collections/nope/documents", {}, headers)
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .post("/admin/cms/collections/post/documents", { notes: "Boil" })
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("updateCmsDocumentWorkflow", () => {
      it("saves a change to a created document and keeps what the change leaves out", async () => {
        const [author, editor] = await getContainer()
          .resolve<IUserModuleService>(Modules.USER)
          .createUsers([
            { email: "author@cms.test" },
            { email: "editor@cms.test" },
          ])
        const { result: created } = await createCmsDocumentWorkflow(
          getContainer()
        ).run({
          input: {
            collection: "post",
            actor_id: author.id,
            document: { title: "Bean stew", notes: "Simmer" },
          },
        })

        const { result: updated } = await updateCmsDocumentWorkflow(
          getContainer()
        ).run({
          input: {
            collection: "post",
            id: created.document.id,
            actor_id: editor.id,
            document: { notes: "Simmer slowly" },
            base_version: created.latest_version!.version,
          },
        })

        expect(created.latest_version).toMatchObject({
          version: 1,
          status: DocumentStatus.DRAFT,
        })
        expect(updated.document).toMatchObject({
          id: created.document.id,
          title: "Bean stew",
          slug: "bean-stew",
          notes: "Simmer slowly",
          mostra_created_by: author.id,
          mostra_updated_by: editor.id,
        })
        expect(updated.latest_version).toMatchObject({
          version: 2,
          snapshot: expect.objectContaining({ notes: "Simmer slowly" }),
        })
      })
    })

    describe("GET /admin/cms/collections/:collection/documents/:id", () => {
      it("returns the document's columns", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", slug: "bean-stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          `/admin/cms/collections/post/documents/${post.id}`,
          headers
        )

        expect(response.status).toBe(200)
        expect(response.data.document).toMatchObject({
          id: post.id,
          title: "Bean stew",
          slug: "bean-stew",
          mostra_status: DocumentStatus.DRAFT,
          sections: [],
        })
      })

      it("returns the area's live blocks in rank order across block types, without the area rows", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const [section] = await content.createTestAreas([
          { mostra_name: "sections", post_id: post.id },
        ])
        const [chop, removed, cook] = await content.createTestCardGrids([
          { title: "Chop", mostra_rank: 0, mostra_area_id: section.id },
          { title: "Gone", mostra_rank: 1, mostra_area_id: section.id },
          { title: "Cook", mostra_rank: 3, mostra_area_id: section.id },
        ])
        const [imageText] = await content.createTestImageTexts([
          {
            body: JSON.stringify(HOT),
            mostra_rank: 2,
            mostra_area_id: section.id,
          },
        ])
        await content.softDeleteTestCardGrids([removed.id])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          `/admin/cms/collections/post/documents/${post.id}`,
          headers
        )
        const { document } = response.data
        const { sections } = document

        expect(sections).toEqual([
          expect.objectContaining({
            id: chop.id,
            mostra_block_type: "card_grid",
            title: "Chop",
          }),
          expect.objectContaining({
            id: imageText.id,
            mostra_block_type: "image_text",
            body: HOT,
          }),
          expect.objectContaining({
            id: cook.id,
            mostra_block_type: "card_grid",
            title: "Cook",
          }),
        ])
        expect(sections[0]).not.toHaveProperty("mostra_rank")
        expect(sections[0]).not.toHaveProperty("mostra_area_id")
        expect(sections[0]).not.toHaveProperty("mostra_allowed")
        expect(document).not.toHaveProperty("mostra_areas")
      })

      it("answers 404 for an unknown or soft-deleted document", async () => {
        const [removed] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        await content.softDeleteTestPosts([removed.id])
        const headers = await createAdminHeaders(getContainer())

        for (const id of [removed.id, "tpost_unknown"]) {
          const { response } = await api
            .get(`/admin/cms/collections/post/documents/${id}`, headers)
            .catch((error: { response: unknown }) => error)

          expect(response.status).toBe(404)
        }
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .get("/admin/cms/collections/post/documents/tpost_1")
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("POST /admin/cms/collections/:collection/documents/:id", () => {
      it("saves the columns sent, keeps the rest and stamps the editor", async () => {
        const [post] = await content.createTestPosts([
          {
            title: "Bean stew",
            slug: "bean-stew",
            notes: "Simmer",
            mostra_created_by: "user_author",
          },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { title: "Bean soup", slug: "bean-stew" },
          headers
        )

        expect(response.status).toBe(200)
        expect(response.data.document).toMatchObject({
          id: post.id,
          title: "Bean soup",
          slug: "bean-stew",
          notes: "Simmer",
          mostra_created_by: "user_author",
          mostra_updated_by: expect.stringMatching(/^user_/),
        })
      })

      it("answers the saved change at the next read, as the Admin reads past the cache", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", slug: "bean-stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const url = `/admin/cms/collections/post/documents/${post.id}`

        await api.get(url, headers)
        await api.get("/admin/cms/collections/post/documents", headers)
        await api.post(url, { title: "Bean soup" }, headers)
        const document = await api.get(url, headers)
        const list = await api.get(
          "/admin/cms/collections/post/documents",
          headers
        )

        expect(document.data.document.title).toBe("Bean soup")
        expect(list.data.documents).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ id: post.id, title: "Bean soup" }),
          ])
        )
      })

      it("clears a column sent as null", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { title: null },
          headers
        )

        expect(response.data.document.title).toBeNull()
      })

      it("fills a slug sent empty from the stored source", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", slug: "old-slug", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { slug: null },
          headers
        )

        expect(response.data.document.slug).toBe("bean-stew")
      })

      it("answers 400 to a required column sent empty", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            `/admin/cms/collections/post/documents/${post.id}`,
            { notes: null, title: "ab" },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message.split("\n")).toEqual(
          expect.arrayContaining([
            "notes: Required",
            "title: Use at least 3 characters",
          ])
        )
      })

      it("answers 422 to the slug of another document, not to its own", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", slug: "bean-stew", notes: "Simmer" },
          { title: "Soup", slug: "soup", notes: "Boil" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            `/admin/cms/collections/post/documents/${post.id}`,
            { slug: "soup" },
            headers
          )
          .catch((error: { response: unknown }) => error)
        const own = await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { slug: "bean-stew", notes: "Simmer slowly" },
          headers
        )

        expect(response.status).toBe(422)
        expect(response.data.message).toBe(
          'slug: "soup" is used by another document'
        )
        expect(own.status).toBe(200)
      })

      it("saves a published document as a draft version, its row left to the store", async () => {
        const [post] = await content.createTestPosts([
          {
            title: "Bean stew",
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
          },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { title: null },
          headers
        )

        expect(response.data.document).toMatchObject({
          title: "Bean stew",
          mostra_has_unpublished_changes: true,
        })
        expect(response.data.latest_version).toMatchObject({
          version: 1,
          status: DocumentStatus.DRAFT,
          snapshot: expect.objectContaining({ title: null }),
        })
        expect((await content.retrieveTestPost(post.id)).title).toBe(
          "Bean stew"
        )
      })

      it("answers 404 for an unknown document", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents/tpost_unknown",
            { notes: "Boil" },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .post("/admin/cms/collections/post/documents/tpost_1", {})
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("blocks in an area", () => {
      /**
       * Creates a draft post with a card grid, an image with text and a card grid through the API.
       *
       * @param headers - The admin's headers.
       * @returns The created document as the API answers it.
       */
      const createPostWithBlocks = async (
        headers: Awaited<ReturnType<typeof createAdminHeaders>>
      ) =>
        (
          await api.post(
            "/admin/cms/collections/post/documents",
            {
              title: "Bean stew",
              notes: "Simmer",
              sections: [
                { mostra_block_type: "card_grid", title: "Chop" },
                { mostra_block_type: "image_text", body: HOT },
                { mostra_block_type: "card_grid", title: "Cook" },
              ],
            },
            headers
          )
        ).data.document

      /**
       * Lists a post's live card grids and images with text, as the test module's service reads them.
       *
       * @param postId - The post's id.
       * @returns The ids of its live blocks of each type.
       */
      const listLiveBlocks = async (postId: string) => {
        const sections = await content.listTestAreas({ post_id: postId })
        const areaIds = sections.map(({ id }) => id)
        const cardGrids = await content.listTestCardGrids({
          mostra_area_id: areaIds,
        })
        const imageTexts = await content.listTestImageTexts({
          mostra_area_id: areaIds,
        })

        return {
          sections: areaIds,
          cardGrids: cardGrids.map(({ id }) => id),
          imageTexts: imageTexts.map(({ id }) => id),
        }
      }

      it("creates a document with blocks and answers them in order, with their ids", async () => {
        const headers = await createAdminHeaders(getContainer())
        const document = await createPostWithBlocks(headers)

        expect(document.sections).toEqual([
          expect.objectContaining({
            id: expect.stringMatching(/^tcgrid_/),
            mostra_block_type: "card_grid",
            title: "Chop",
          }),
          expect.objectContaining({
            id: expect.stringMatching(/^timgtx_/),
            mostra_block_type: "image_text",
            body: HOT,
          }),
          expect.objectContaining({
            id: expect.stringMatching(/^tcgrid_/),
            mostra_block_type: "card_grid",
            title: "Cook",
          }),
        ])
        expect(document).not.toHaveProperty("mostra_areas")
      })

      it("reorders the blocks sent with their ids, keeping one row per block", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await createPostWithBlocks(headers)
        const [chop, hot, cook] = created.sections
        const reordered = [
          { id: cook.id, mostra_block_type: "card_grid", title: "Cook" },
          { id: chop.id, mostra_block_type: "card_grid", title: "Chop" },
          { id: hot.id, mostra_block_type: "image_text", body: HOT },
        ]

        await api.post(
          `/admin/cms/collections/post/documents/${created.id}`,
          { sections: reordered, mostra_base_version: 1 },
          headers
        )
        const response = await api.post(
          `/admin/cms/collections/post/documents/${created.id}`,
          { sections: reordered, mostra_base_version: 2 },
          headers
        )

        expect(
          response.data.document.sections.map(({ id }: { id: string }) => id)
        ).toEqual([cook.id, chop.id, hot.id])
        const live = await listLiveBlocks(created.id)

        expect(live.sections).toHaveLength(1)
        expect(live.cardGrids.sort()).toEqual([chop.id, cook.id].sort())
        expect(live.imageTexts).toEqual([hot.id])
      })

      it("removes a block the area no longer carries, and replaces one whose type changed", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await createPostWithBlocks(headers)
        const [chop, hot] = created.sections

        const response = await api.post(
          `/admin/cms/collections/post/documents/${created.id}`,
          {
            sections: [
              { id: chop.id, mostra_block_type: "card_grid", title: "Chop" },
              { id: hot.id, mostra_block_type: "card_grid", title: "Rest" },
            ],
            mostra_base_version: 1,
          },
          headers
        )
        const [kept, replaced] = response.data.document.sections

        expect(kept).toMatchObject({ id: chop.id, title: "Chop" })
        expect(replaced).toMatchObject({
          mostra_block_type: "card_grid",
          title: "Rest",
        })
        expect(replaced.id).not.toBe(hot.id)
        expect(await listLiveBlocks(created.id)).toEqual({
          sections: [expect.any(String)],
          cardGrids: expect.arrayContaining([chop.id, replaced.id]),
          imageTexts: [],
        })
      })

      it("keeps an area the body leaves out", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await createPostWithBlocks(headers)

        const response = await api.post(
          `/admin/cms/collections/post/documents/${created.id}`,
          { title: "Bean soup", mostra_base_version: 1 },
          headers
        )

        expect(
          response.data.document.sections.map(({ id }: { id: string }) => id)
        ).toEqual(created.sections.map(({ id }: { id: string }) => id))
      })

      it.each([
        [
          "a block of an unknown type with values",
          [{ mostra_block_type: "video", url: "x" }],
          /^sections\.0/,
        ],
        [
          "a block of an unknown type sent as an id and a type",
          [{ id: "tvid_1", mostra_block_type: "video" }],
          /^sections\.0: This block type is not allowed here$/,
        ],
        [
          "a block field of the wrong type",
          [{ mostra_block_type: "card_grid", title: 3 }],
          /^sections\.0\.title: /,
        ],
      ])("answers 400 at its path to %s", async (_name, sections, line) => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            { title: "Bean stew", notes: "Simmer", sections },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message.split("\n")).toEqual(
          expect.arrayContaining([expect.stringMatching(line)])
        )
      })

      it("deletes a document's areas and blocks with it", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await createPostWithBlocks(headers)

        await api.delete(
          `/admin/cms/collections/post/documents/${created.id}`,
          headers
        )

        expect(await listLiveBlocks(created.id)).toEqual({
          sections: [],
          cardGrids: [],
          imageTexts: [],
        })
      })
    })

    describe("areas in a block", () => {
      /**
       * Creates a draft post with a card grid holding, in its items, a card and a card grid with a card of its own.
       *
       * @param headers - The admin's headers.
       * @returns The created document as the API answers it.
       */
      const createPostWithCards = async (
        headers: Awaited<ReturnType<typeof createAdminHeaders>>
      ) =>
        (
          await api.post(
            "/admin/cms/collections/post/documents",
            {
              title: "Bean stew",
              notes: "Simmer",
              sections: [
                {
                  mostra_block_type: "card_grid",
                  title: "Chop",
                  items: [
                    { mostra_block_type: "card", title: "Sharp knife" },
                    {
                      mostra_block_type: "card_grid",
                      title: "Halve",
                      items: [
                        { mostra_block_type: "card", title: "Cut side down" },
                      ],
                    },
                  ],
                },
              ],
            },
            headers
          )
        ).data.document

      /**
       * Lists a post's live area rows, card grids and cards, as the test module's service reads them.
       *
       * @param postId - The post's id.
       * @returns The ids of its live rows of each kind.
       */
      const listLiveRows = async (postId: string) => {
        const sections = await content.listTestAreas({ post_id: postId })
        const areaIds = sections.map(({ id }) => id)
        const cardGrids = await content.listTestCardGrids({
          mostra_area_id: areaIds,
        })
        const cards = await content.listTestCards({ mostra_area_id: areaIds })

        return {
          sections: areaIds.sort(),
          cardGrids: cardGrids.map(({ id }) => id).sort(),
          cards: cards.map(({ id }) => id).sort(),
        }
      }

      it("creates a card grid's items two levels deep and answers them under their card grids, with their ids", async () => {
        const headers = await createAdminHeaders(getContainer())
        const document = await createPostWithCards(headers)
        const [chop] = document.sections

        expect(chop.items).toEqual([
          expect.objectContaining({
            id: expect.stringMatching(/^tcard_/),
            mostra_block_type: "card",
            title: "Sharp knife",
          }),
          expect.objectContaining({
            id: expect.stringMatching(/^tcgrid_/),
            mostra_block_type: "card_grid",
            title: "Halve",
            items: [
              expect.objectContaining({
                mostra_block_type: "card",
                title: "Cut side down",
              }),
            ],
          }),
        ])
        expect(chop.items[0]).not.toHaveProperty("mostra_rank")
        expect(chop.items[0]).not.toHaveProperty("mostra_area_id")
        expect((await listLiveRows(document.id)).sections).toHaveLength(3)
      })

      it("moves a card between card grids and saves again with the returned ids, writing no new rows", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await createPostWithCards(headers)
        const before = await listLiveRows(created.id)
        const [chop] = created.sections
        const [sharp, halve] = chop.items
        const body = {
          sections: [
            {
              id: chop.id,
              mostra_block_type: "card_grid",
              title: "Chop",
              items: [
                {
                  id: halve.id,
                  mostra_block_type: "card_grid",
                  title: "Halve",
                  items: [
                    {
                      id: halve.items[0].id,
                      mostra_block_type: "card",
                      title: "Cut side down",
                    },
                    {
                      id: sharp.id,
                      mostra_block_type: "card",
                      title: "Sharp knife",
                    },
                  ],
                },
              ],
            },
          ],
        }

        await api.post(
          `/admin/cms/collections/post/documents/${created.id}`,
          { ...body, mostra_base_version: 1 },
          headers
        )
        const response = await api.post(
          `/admin/cms/collections/post/documents/${created.id}`,
          { ...body, mostra_base_version: 2 },
          headers
        )
        const [saved] = response.data.document.sections

        expect(saved.items.map(({ id }: { id: string }) => id)).toEqual([
          halve.id,
        ])
        expect(
          saved.items[0].items.map(({ id }: { id: string }) => id)
        ).toEqual([halve.items[0].id, sharp.id])
        expect(await listLiveRows(created.id)).toEqual(before)
      })

      it("answers 400 at its path to a type the block's area does not list", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            {
              title: "Bean stew",
              notes: "Simmer",
              sections: [
                {
                  mostra_block_type: "card_grid",
                  items: [{ mostra_block_type: "image_text", body: HOT }],
                },
              ],
            },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message.split("\n")).toEqual(
          expect.arrayContaining([
            expect.stringMatching(/^sections\.0\.items\.0/),
          ])
        )
      })

      it("removes a card grid with everything its items hold, at two levels", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await createPostWithCards(headers)

        await api.post(
          `/admin/cms/collections/post/documents/${created.id}`,
          { sections: [], mostra_base_version: 1 },
          headers
        )

        expect(await listLiveRows(created.id)).toEqual({
          sections: [expect.any(String)],
          cardGrids: [],
          cards: [],
        })
      })

      it("deletes a document's nested areas and blocks with it", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await createPostWithCards(headers)

        await api.delete(
          `/admin/cms/collections/post/documents/${created.id}`,
          headers
        )

        expect(await listLiveRows(created.id)).toEqual({
          sections: [],
          cardGrids: [],
          cards: [],
        })
      })
    })

    describe("deleteCmsDocumentContentStep compensation", () => {
      it("restores a deleted post without the card grid an earlier save removed", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const [section] = await content.createTestAreas([
          { mostra_name: "sections", post_id: post.id },
        ])
        const [removed, kept] = await content.createTestCardGrids([
          { title: "Gone", mostra_rank: 0, mostra_area_id: section.id },
          { title: "Kept", mostra_rank: 1, mostra_area_id: section.id },
        ])

        await content.softDeleteTestCardGrids([removed.id])

        const { errors } = await deleteThenFailWorkflow(getContainer()).run({
          input: { id: post.id },
          throwOnError: false,
        })
        const cardGrids = await content.listTestCardGrids({
          mostra_area_id: section.id,
        })

        expect(errors[0].error.message).toBe("Stop after the delete")
        expect(cardGrids.map(({ id }) => id)).toEqual([kept.id])
        expect(await content.listTestPosts({ id: post.id })).toHaveLength(1)
        expect(await content.listTestAreas({ id: section.id })).toHaveLength(1)
      })

      it("restores a deleted post's card grid items without the card an earlier save removed", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const [section] = await content.createTestAreas([
          { mostra_name: "sections", post_id: post.id },
        ])
        const [cardGrid] = await content.createTestCardGrids([
          { title: "Chop", mostra_rank: 0, mostra_area_id: section.id },
        ])
        const [items] = await content.createTestAreas([
          {
            mostra_name: "items",
            mostra_parent_id: cardGrid.id,
            post_id: post.id,
          },
        ])
        const [removed, kept] = await content.createTestCards([
          { title: "Gone", mostra_rank: 0, mostra_area_id: items.id },
          { title: "Kept", mostra_rank: 1, mostra_area_id: items.id },
        ])

        await content.softDeleteTestCards([removed.id])

        const { errors } = await deleteThenFailWorkflow(getContainer()).run({
          input: { id: post.id },
          throwOnError: false,
        })
        const live = await content.listTestCards({ mostra_area_id: items.id })

        expect(errors[0].error.message).toBe("Stop after the delete")
        expect(live.map(({ id }) => id)).toEqual([kept.id])
        expect(await content.listTestAreas({ id: items.id })).toHaveLength(1)
      })

      it("restores a deleted post with the live card grid of an area the config no longer has", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const [aside] = await content.createTestAreas([
          { mostra_name: "aside", post_id: post.id },
        ])
        const [removed, kept] = await content.createTestCardGrids([
          { title: "Gone", mostra_rank: 0, mostra_area_id: aside.id },
          { title: "Kept", mostra_rank: 1, mostra_area_id: aside.id },
        ])

        await content.softDeleteTestCardGrids([removed.id])

        const { errors } = await deleteThenFailWorkflow(getContainer()).run({
          input: { id: post.id },
          throwOnError: false,
        })
        const cardGrids = await content.listTestCardGrids({
          mostra_area_id: aside.id,
        })

        expect(errors[0].error.message).toBe("Stop after the delete")
        expect(cardGrids.map(({ id }) => id)).toEqual([kept.id])
        expect(await content.listTestAreas({ id: aside.id })).toHaveLength(1)
      })
    })

    describe("publishCmsDocumentWorkflow and unpublishCmsDocumentWorkflow", () => {
      it("refuses a publish without the fields it needs, then publishes and unpublishes", async () => {
        const [post] = await content.createTestPosts([{ notes: "Simmer" }])

        const input = {
          collection: "post",
          id: post.id,
          actor_id: "user_1",
        }
        const refused = await publishCmsDocumentWorkflow(getContainer())
          .run({ input })
          .catch((error: { message: string }) => error)

        expect(refused).toMatchObject({ message: "title: Required" })
        expect((await content.retrieveTestPost(post.id)).mostra_status).toBe(
          "draft"
        )

        await content.updateTestPosts({ id: post.id, title: "Bean stew" })
        const { result: published } = await publishCmsDocumentWorkflow(
          getContainer()
        ).run({ input })

        expect(published.document).toMatchObject({
          id: post.id,
          mostra_status: DocumentStatus.PUBLISHED,
          mostra_published_at: expect.anything(),
        })

        const { result: unpublished } = await unpublishCmsDocumentWorkflow(
          getContainer()
        ).run({ input })

        expect(published.latest_version).toMatchObject({
          version: 1,
          status: DocumentStatus.PUBLISHED,
        })
        expect(unpublished.latest_version).toMatchObject({
          version: 2,
          status: DocumentStatus.DRAFT,
        })
        expect(unpublished.document).toMatchObject({
          id: post.id,
          mostra_status: DocumentStatus.DRAFT,
          mostra_published_at: null,
        })
      })
    })

    describe("POST /admin/cms/collections/:collection/documents/:id/publish", () => {
      it("publishes a draft", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          `/admin/cms/collections/post/documents/${post.id}/publish`,
          {},
          headers
        )

        expect(response.status).toBe(200)
        expect(response.data.document).toMatchObject({
          id: post.id,
          mostra_status: DocumentStatus.PUBLISHED,
          mostra_published_at: expect.any(String),
        })
      })

      it("answers 400 with a line per field the publish needs", async () => {
        const [post] = await content.createTestPosts([{ notes: "Simmer" }])
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            `/admin/cms/collections/post/documents/${post.id}/publish`,
            {},
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message).toBe("title: Required")
      })

      it("answers 400 to a document already published", async () => {
        const [post] = await content.createTestPosts([
          {
            title: "Bean stew",
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
          },
        ])
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            `/admin/cms/collections/post/documents/${post.id}/publish`,
            {},
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message).toBe(
          `Document "${post.id}" is already published`
        )
      })

      it("answers that a document is already published before it checks the fields", async () => {
        const [post] = await content.createTestPosts([
          { notes: "Simmer", mostra_status: DocumentStatus.PUBLISHED },
        ])
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            `/admin/cms/collections/post/documents/${post.id}/publish`,
            {},
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message).toBe(
          `Document "${post.id}" is already published`
        )
      })

      it("answers 404 for an unknown document", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents/tpost_unknown/publish",
            {},
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .post("/admin/cms/collections/post/documents/tpost_1/publish", {})
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("POST /admin/cms/collections/:collection/documents/:id/unpublish", () => {
      it("turns a published document back into a draft", async () => {
        const [post] = await content.createTestPosts([
          {
            title: "Bean stew",
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: new Date(),
          },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          `/admin/cms/collections/post/documents/${post.id}/unpublish`,
          {},
          headers
        )

        expect(response.data.document).toMatchObject({
          mostra_status: DocumentStatus.DRAFT,
          mostra_published_at: null,
        })
      })

      it("answers 400 to a draft", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            `/admin/cms/collections/post/documents/${post.id}/unpublish`,
            {},
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .post("/admin/cms/collections/post/documents/tpost_1/unpublish", {})
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("DELETE /admin/cms/collections/:collection/documents/:id", () => {
      it("deletes a published document, which then answers 404 and leaves the list", async () => {
        const [post] = await content.createTestPosts([
          {
            title: "Bean stew",
            slug: "bean-stew",
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
          },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.delete(
          `/admin/cms/collections/post/documents/${post.id}`,
          headers
        )
        const { response: read } = await api
          .get(`/admin/cms/collections/post/documents/${post.id}`, headers)
          .catch((error: { response: unknown }) => error)
        const list = await api.get(
          "/admin/cms/collections/post/documents",
          headers
        )

        expect(response.data).toEqual({
          id: post.id,
          object: "cms_document",
          deleted: true,
        })
        expect(read.status).toBe(404)
        expect(
          list.data.documents.map(({ id }: { id: string }) => id)
        ).not.toContain(post.id)
      })

      it("frees the deleted document's slug for another document", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", slug: "bean-stew", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        await api.delete(
          `/admin/cms/collections/post/documents/${post.id}`,
          headers
        )
        const response = await api.post(
          "/admin/cms/collections/post/documents",
          { title: "Bean stew", slug: "bean-stew", notes: "Boil" },
          headers
        )

        expect(response.data.document.slug).toBe("bean-stew")
      })

      it("answers 404 for an unknown document", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .delete(
            "/admin/cms/collections/post/documents/tpost_unknown",
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .delete("/admin/cms/collections/post/documents/tpost_1")
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("rich text fields", () => {
      const BODY = buildRichText("Slow cooked", 1)

      /**
       * Posts to a post's route and answers the response, a refused one included.
       *
       * @param path - The path under the post collection.
       * @param body - The body.
       * @param headers - The admin's request options.
       * @returns The response.
       */
      const sendPost = async (
        path: string,
        body: Record<string, unknown>,
        headers: Record<string, unknown>
      ) =>
        api
          .post(`/admin/cms/collections/post/${path}`, body, headers)
          .catch((error: { response: unknown }) => error.response)

      it("saves a document's and a block's rich text, stores their JSON and answers them as objects", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await sendPost(
          "documents",
          {
            title: "Bean stew",
            notes: "Simmer",
            body: BODY,
            sections: [{ mostra_block_type: "image_text", body: HOT }],
          },
          headers
        )
        const { document, latest_version } = response.data
        const [post] = await content.listTestPosts({ id: document.id })
        const [imageText] = await content.listTestImageTexts({})

        expect(response.status).toBe(200)
        expect(document.body).toEqual(BODY)
        expect(document.sections[0].body).toEqual(HOT)
        expect(latest_version.snapshot.body).toEqual(BODY)
        expect(JSON.parse(post.body!)).toEqual(BODY)
        expect(JSON.parse(imageText.body!)).toEqual(HOT)
      })

      it("stores an emptied editor as null, and leaves an unchanged one out of the changed fields", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await sendPost(
          "documents",
          { title: "Bean stew", notes: "Simmer", body: BODY },
          headers
        )
        const id = created.data.document.id
        const unchanged = await sendPost(
          `documents/${id}`,
          { title: "Bean soup", body: BODY, mostra_base_version: 1 },
          headers
        )
        const emptied = await sendPost(
          `documents/${id}`,
          {
            body: {
              root: {
                type: "root",
                children: [{ type: "paragraph", children: [] }],
              },
            },
            mostra_base_version: 2,
          },
          headers
        )
        const [post] = await content.listTestPosts({ id })
        const { versions } = (
          await api.get(
            `/admin/cms/collections/post/documents/${id}/versions`,
            headers
          )
        ).data

        expect(unchanged.status).toBe(200)
        expect(emptied.data.document.body).toBeNull()
        expect(post.body).toBeNull()
        expect(versions[1].changed_fields).toEqual(["title"])
        expect(versions[0].changed_fields).toEqual(["body"])
      })

      it("reads a column holding plain text as one paragraph per line", async () => {
        const [post] = await content.createTestPosts([
          { title: "Bean stew", notes: "Simmer", body: "Soak\nSimmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          `/admin/cms/collections/post/documents/${post.id}`,
          headers
        )

        expect(
          response.data.document.body.root.children.map(
            ({ children }: { children: { text: string }[] }) =>
              children.map(({ text }) => text)
          )
        ).toEqual([["Soak"], ["Simmer"]])
      })

      it("answers 400 at the field's path to a node, a link and a heading the field does not take, and writes nothing", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await sendPost(
          "documents",
          {
            title: "Bean stew",
            notes: "Simmer",
            body: {
              root: {
                type: "root",
                children: [{ type: "heading", tag: "h1", children: [] }],
              },
            },
            sections: [
              {
                mostra_block_type: "image_text",
                body: {
                  root: {
                    type: "root",
                    children: [
                      {
                        type: "paragraph",
                        children: [
                          {
                            type: "link",
                            url: "javascript:alert(1)",
                            children: [{ type: "text", text: "a" }],
                          },
                        ],
                      },
                    ],
                  },
                },
              },
              {
                mostra_block_type: "image_text",
                body: {
                  root: {
                    type: "root",
                    children: [{ type: "table", children: [] }],
                  },
                },
              },
            ],
          },
          headers
        )
        const [, count] = await content.listAndCountTestPosts()

        expect(response.status).toBe(400)
        expect(response.data.message.split("\n")).toEqual(
          expect.arrayContaining([
            "body: Use a heading level of h2, h3 or h4",
            "sections.0.body: Use a link starting with http://, https://, mailto:, tel: or /",
            'sections.1.body: Remove the "table" element: this field does not allow it',
          ])
        )
        expect(count).toBe(3)
      })

      it("answers a refused document at its field from the validate route", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await sendPost(
          "validate",
          { notes: "Simmer", body: "Plain text" },
          headers
        )

        expect(response.status).toBe(200)
        expect(response.data.errors).toEqual([
          {
            path: "body",
            message: "This value is not a rich text document",
          },
        ])
      })

      it("restores an older version's rich text into the column", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = await sendPost(
          "documents",
          { title: "Bean stew", notes: "Simmer", body: BODY },
          headers
        )
        const id = created.data.document.id
        await sendPost(
          `documents/${id}`,
          { body: buildRichText("Quick"), mostra_base_version: 1 },
          headers
        )
        const first = (
          await api.get(
            `/admin/cms/collections/post/documents/${id}/versions`,
            headers
          )
        ).data.versions.at(-1)

        const restored = await sendPost(
          `documents/${id}/versions/${first.id}/restore`,
          { mostra_base_version: 2 },
          headers
        )
        const [post] = await content.listTestPosts({ id })

        expect(restored.status).toBe(200)
        expect(restored.data.document.body).toEqual(BODY)
        expect(JSON.parse(post.body!)).toEqual(BODY)
      })

      it("writes the stored text back when a save fails after the content step", async () => {
        const [post] = await content.createTestPosts([
          {
            title: "Bean stew",
            notes: "Simmer",
            body: JSON.stringify(BODY),
          },
        ])

        const { errors } = await updateThenFailWorkflow(getContainer()).run({
          input: { id: post.id, body: buildRichText("Quick") },
          throwOnError: false,
        })
        const [after] = await content.listTestPosts({ id: post.id })

        expect(errors).toHaveLength(1)
        expect(after.body).toBe(JSON.stringify(BODY))
      })
    })

    describe("media fields", () => {
      const createdKeys: string[] = []

      /**
       * Stores a file through the File Module, as `FileMediaProvider` uploads it, and keeps its key so
       * the file is deleted after the test.
       *
       * @param filename - The file's name.
       * @returns The File Module's key and URL.
       */
      const createFile = async (filename: string) => {
        const file = await getContainer()
          .resolve<IFileModuleService>(Modules.FILE)
          .createFiles({
            filename,
            mimeType: "image/png",
            content: Buffer.from("png bytes").toString("base64"),
            access: "public",
          })

        createdKeys.push(file.id)
        return file
      }

      afterEach(async () => {
        await getContainer()
          .resolve<IFileModuleService>(Modules.FILE)
          .deleteFiles(createdKeys.splice(0))
      })

      it("saves the files' keys and reads each record back in place of its key", async () => {
        const cover = await createFile("cover.png")
        const photo = await createFile("photo.png")
        const headers = await createAdminHeaders(getContainer())
        const created = await api.post(
          "/admin/cms/collections/post/documents",
          { notes: "Simmer", cover: cover.id, gallery: [photo.id, cover.id] },
          headers
        )
        const read = await api.get(
          `/admin/cms/collections/post/documents/${created.data.document.id}`,
          headers
        )
        const stored = await content.retrieveTestPost(created.data.document.id)

        expect(stored.cover).toBe(cover.id)
        expect(stored.gallery).toEqual([photo.id, cover.id])
        for (const answer of [created.data, read.data]) {
          expect(answer.document.cover).toEqual({
            id: cover.id,
            url: cover.url,
          })
          expect(answer.document.gallery).toEqual([
            { id: photo.id, url: photo.url },
            { id: cover.id, url: cover.url },
          ])
          expect(answer.latest_version.snapshot.cover).toEqual({
            id: cover.id,
            url: cover.url,
          })
        }
      })

      it("answers 400 at the field's path to a key the File Module does not hold", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            { notes: "Simmer", cover: "lost.png" },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message).toBe(
          'cover: The file "lost.png" was not found'
        )
      })

      it("answers 400 to more files than the field's max", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/documents",
            { notes: "Simmer", gallery: ["a.png", "b.png", "c.png", "d.png"] },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
        expect(response.data.message).toContain("gallery: Keep at most 3 files")
      })
    })

    describe("versions of a document", () => {
      /**
       * Creates a post through the API, as its version 1.
       *
       * @param headers - The admin's request options.
       * @param body - The post's columns.
       * @returns The post's id.
       */
      const createPost = async (
        headers: Record<string, unknown>,
        body: Record<string, unknown> = { title: "Bean stew", notes: "Simmer" }
      ): Promise<string> =>
        (await api.post("/admin/cms/collections/post/documents", body, headers))
          .data.document.id

      /**
       * Posts to a post's route and answers the response, a refused one included.
       *
       * @param path - The path under the post.
       * @param body - The body.
       * @param headers - The admin's request options.
       * @returns The response.
       */
      const post = async (
        path: string,
        body: Record<string, unknown>,
        headers: Record<string, unknown>
      ) =>
        api
          .post(`/admin/cms/collections/post/documents/${path}`, body, headers)
          .catch((error: { response: unknown }) => error.response)

      it("keeps a published document's row until its draft is published", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(`${id}/publish`, { mostra_base_version: 1 }, headers)

        const saved = await post(
          id,
          { title: "Bean soup", mostra_base_version: 2 },
          headers
        )
        const read = await api.get(
          `/admin/cms/collections/post/documents/${id}`,
          headers
        )
        const list = await api.get(
          "/admin/cms/collections/post/documents",
          headers
        )

        expect(saved.data.latest_version).toMatchObject({
          version: 3,
          status: DocumentStatus.DRAFT,
        })
        expect(read.data.document).toMatchObject({
          title: "Bean stew",
          mostra_has_unpublished_changes: true,
        })
        expect(read.data.latest_version.snapshot.title).toBe("Bean soup")
        expect(
          list.data.documents.find(
            (document: { id: string }) => document.id === id
          ).mostra_has_unpublished_changes
        ).toBe(true)

        const published = await post(
          `${id}/publish`,
          { mostra_base_version: 3 },
          headers
        )

        expect(published.data.document).toMatchObject({
          title: "Bean soup",
          mostra_status: DocumentStatus.PUBLISHED,
          mostra_has_unpublished_changes: false,
        })
        expect(published.data.latest_version).toMatchObject({
          version: 4,
          status: DocumentStatus.PUBLISHED,
        })
      })

      it("lists each document with its newest published version and its live title", async () => {
        const headers = await createAdminHeaders(getContainer())
        const published = await createPost(headers)
        const draft = await createPost(headers, {
          title: "Pie",
          notes: "Bake",
        })
        await post(`${published}/publish`, { mostra_base_version: 1 }, headers)
        await post(
          published,
          { title: "Bean soup", mostra_base_version: 2 },
          headers
        )

        const list = await api.get(
          "/admin/cms/collections/post/documents",
          headers
        )
        const findListedDocument = (id: string) =>
          list.data.documents.find(
            (document: { id: string }) => document.id === id
          )

        expect(findListedDocument(published)).toMatchObject({
          title: "Bean stew",
          mostra_published_version: 2,
          mostra_has_unpublished_changes: true,
        })
        expect(findListedDocument(draft)).toMatchObject({
          title: "Pie",
          mostra_published_version: null,
        })

        await post(`${published}/unpublish`, {}, headers)
        const afterUnpublish = await api.get(
          "/admin/cms/collections/post/documents",
          headers
        )

        expect(
          afterUnpublish.data.documents.find(
            (document: { id: string }) => document.id === published
          ).mostra_published_version
        ).toBeNull()
      })

      it("refuses a save and a publish from a version that is no longer the latest", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(id, { notes: "Boil", mostra_base_version: 1 }, headers)

        const save = await post(
          id,
          { notes: "Bake", mostra_base_version: 1 },
          headers
        )
        const publish = await post(
          `${id}/publish`,
          { mostra_base_version: 1 },
          headers
        )

        for (const response of [save, publish]) {
          expect(response.status).toBe(400)
          expect(response.data.message).toMatch(
            /^Version 2 was saved by user_\w+ after the one you edited\. Reload to see it\.$/
          )
        }
      })

      it("refuses a publish with nothing new to publish", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(`${id}/publish`, { mostra_base_version: 1 }, headers)

        const again = await post(
          `${id}/publish`,
          { mostra_base_version: 2 },
          headers
        )

        expect(again.status).toBe(400)
        expect(again.data.message).toBe(`Document "${id}" is already published`)
      })

      it("checks a draft's slug against the other documents only at publish", async () => {
        await content.createTestPosts([{ slug: "soup", notes: "Boil" }])
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(`${id}/publish`, { mostra_base_version: 1 }, headers)

        const saved = await post(
          id,
          { slug: "soup", mostra_base_version: 2 },
          headers
        )
        const publish = await post(
          `${id}/publish`,
          { mostra_base_version: 3 },
          headers
        )

        expect(saved.status).toBe(200)
        expect(publish.status).toBe(422)
        expect(publish.data.message).toBe(
          'slug: "soup" is used by another document'
        )
      })

      it("records an unpublish, keeping a waiting draft as what the Admin edits", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(`${id}/publish`, { mostra_base_version: 1 }, headers)
        await post(id, { title: "Bean soup", mostra_base_version: 2 }, headers)

        const unpublished = await post(`${id}/unpublish`, {}, headers)
        const versions = await getContainer()
          .resolve<CmsModuleService>(CMS_MODULE)
          .listMostraCmsVersions(
            { collection: "post", document_id: id },
            { order: { version: "ASC" } }
          )

        expect(unpublished.data.document.mostra_status).toBe("draft")
        expect(unpublished.data.latest_version.snapshot.title).toBe("Bean soup")
        expect(versions.map(({ change_type }) => change_type)).toEqual([
          "save",
          "publish",
          "save",
          "unpublish",
        ])
      })

      it("lists the history newest first and reads one version with its snapshot", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(id, { title: "Bean soup", mostra_base_version: 1 }, headers)

        const history = await api.get(
          `/admin/cms/collections/post/documents/${id}/versions?limit=1`,
          headers
        )
        const first = (
          await api.get(
            `/admin/cms/collections/post/documents/${id}/versions`,
            headers
          )
        ).data.versions.at(-1)
        const version = await api.get(
          `/admin/cms/collections/post/documents/${id}/versions/${first.id}`,
          headers
        )

        expect(history.data).toMatchObject({ count: 2, limit: 1, offset: 0 })
        expect(history.data.versions[0]).toMatchObject({
          version: 2,
          change_type: DocumentUpdateAction.SAVE,
          changed_fields: ["title"],
          latest: true,
        })
        expect(history.data.versions[0]).not.toHaveProperty("snapshot")
        expect(version.data.version).toMatchObject({
          version: 1,
          snapshot: expect.objectContaining({ title: "Bean stew" }),
        })
      })

      it("keeps a published page's blocks until its draft is published, then gives a new block its id for later saves", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = (
          await api.post(
            "/admin/cms/collections/post/documents",
            {
              title: "Bean stew",
              notes: "Simmer",
              sections: [{ mostra_block_type: "card_grid", title: "Chop" }],
            },
            headers
          )
        ).data.document
        const [chop] = created.sections
        await post(`${created.id}/publish`, { mostra_base_version: 1 }, headers)

        const draft = await post(
          created.id,
          {
            sections: [
              { mostra_block_type: "image_text", body: HOT },
              { id: chop.id, mostra_block_type: "card_grid", title: "Dice" },
            ],
            mostra_base_version: 2,
          },
          headers
        )
        const cardGridsBefore = await content.listTestCardGrids({ id: chop.id })
        const imageTextsBefore = await content.listTestImageTexts({})

        expect(draft.data.document.sections).toEqual([
          expect.objectContaining({ id: chop.id, title: "Chop" }),
        ])
        expect(draft.data.latest_version).toMatchObject({
          version: 3,
          status: DocumentStatus.DRAFT,
          snapshot: expect.objectContaining({
            // The new block has the field its body left out, and the stored one is as sent.
            sections: [
              { mostra_block_type: "image_text", body: HOT, image: null },
              { id: chop.id, mostra_block_type: "card_grid", title: "Dice" },
            ],
          }),
        })
        expect(cardGridsBefore[0].title).toBe("Chop")
        expect(imageTextsBefore).toEqual([])

        const published = await post(
          `${created.id}/publish`,
          { mostra_base_version: 3 },
          headers
        )
        const [hot, dice] = published.data.document.sections

        expect(hot).toMatchObject({
          id: expect.stringMatching(/^timgtx_/),
          body: HOT,
        })
        expect(dice).toMatchObject({ id: chop.id, title: "Dice" })
        expect(published.data.latest_version.snapshot.sections).toEqual([
          {
            id: hot.id,
            mostra_block_type: "image_text",
            body: HOT,
            image: null,
          },
          {
            id: chop.id,
            mostra_block_type: "card_grid",
            title: "Dice",
            items: [],
          },
        ])

        const saved = await post(
          created.id,
          {
            sections: published.data.latest_version.snapshot.sections,
            mostra_base_version: 4,
          },
          headers
        )
        const republished = await post(
          `${created.id}/publish`,
          { mostra_base_version: 5 },
          headers
        )

        expect(saved.status).toBe(200)
        expect(
          republished.data.document.sections.map(({ id }: { id: string }) => id)
        ).toEqual([hot.id, chop.id])
        expect(await content.listTestImageTexts({})).toHaveLength(1)
      })

      it("gives a card added to a card grid in a draft its id at publish, kept by a later save", async () => {
        const headers = await createAdminHeaders(getContainer())
        const created = (
          await api.post(
            "/admin/cms/collections/post/documents",
            {
              title: "Bean stew",
              notes: "Simmer",
              sections: [
                { mostra_block_type: "card_grid", title: "Chop", items: [] },
              ],
            },
            headers
          )
        ).data.document
        const [chop] = created.sections
        await post(`${created.id}/publish`, { mostra_base_version: 1 }, headers)
        await post(
          created.id,
          {
            sections: [
              {
                id: chop.id,
                mostra_block_type: "card_grid",
                title: "Chop",
                items: [{ mostra_block_type: "card", title: "Sharp knife" }],
              },
            ],
            mostra_base_version: 2,
          },
          headers
        )

        const published = await post(
          `${created.id}/publish`,
          { mostra_base_version: 3 },
          headers
        )
        const [card] = published.data.document.sections[0].items

        expect(card).toMatchObject({
          id: expect.stringMatching(/^tcard_/),
          title: "Sharp knife",
        })

        const saved = await post(
          created.id,
          {
            sections: published.data.latest_version.snapshot.sections,
            mostra_base_version: 4,
          },
          headers
        )
        const republished = await post(
          `${created.id}/publish`,
          { mostra_base_version: 5 },
          headers
        )

        expect(saved.status).toBe(200)
        expect(republished.data.document.sections[0].items).toEqual([
          expect.objectContaining({ id: card.id }),
        ])
        expect(await content.listTestCards({})).toHaveLength(1)
      })

      it("counts an area in a version's changed fields when its blocks change", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)

        await post(
          id,
          {
            sections: [{ mostra_block_type: "card_grid", title: "Chop" }],
            mostra_base_version: 1,
          },
          headers
        )
        const [newest] = (
          await api.get(
            `/admin/cms/collections/post/documents/${id}/versions`,
            headers
          )
        ).data.versions

        expect(newest.changed_fields).toEqual(["sections"])
      })

      it("restores a version without the blocks of a type its area no longer allows", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        const cmsService = getContainer().resolve<CmsModuleService>(CMS_MODULE)
        const [first] = await cmsService.listMostraCmsVersions({
          collection: "post",
          document_id: id,
        })

        await cmsService.updateMostraCmsVersions({
          id: first.id,
          snapshot: {
            ...first.snapshot,
            sections: [
              { id: "tvid_1", mostra_block_type: "video", url: "x" },
              { mostra_block_type: "card_grid", title: "Chop" },
            ],
          },
        })

        const restored = await post(
          `${id}/versions/${first.id}/restore`,
          { mostra_base_version: 1 },
          headers
        )

        expect(restored.status).toBe(200)
        expect(restored.data.document.sections).toEqual([
          expect.objectContaining({
            mostra_block_type: "card_grid",
            title: "Chop",
          }),
        ])
      })

      it("publishes a draft recorded before a field and an area left the config, without them", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(
          id,
          {
            sections: [{ mostra_block_type: "card_grid", title: "Chop" }],
            mostra_base_version: 1,
          },
          headers
        )
        const cmsService = getContainer().resolve<CmsModuleService>(CMS_MODULE)
        const [draft] = await cmsService.listMostraCmsVersions({
          collection: "post",
          document_id: id,
          latest: true,
        })
        const [cardGrid] = (draft.snapshot as { sections: object[] }).sections

        await cmsService.updateMostraCmsVersions({
          id: draft.id,
          snapshot: {
            ...draft.snapshot,
            subtitle: "Old",
            aside: [{ mostra_block_type: "card_grid", title: "Old" }],
            sections: [{ ...cardGrid, color: "red" }],
          },
        })

        const published = await post(
          `${id}/publish`,
          { mostra_base_version: 2 },
          headers
        )

        expect(published.status).toBe(200)
        expect(published.data.document).toMatchObject({
          mostra_status: DocumentStatus.PUBLISHED,
          sections: [expect.objectContaining({ title: "Chop" })],
        })
        expect(published.data.latest_version.snapshot).not.toHaveProperty(
          "subtitle"
        )
        expect(published.data.latest_version.snapshot).not.toHaveProperty(
          "aside"
        )
        expect(await content.listTestCardGrids({})).toHaveLength(1)
      })

      it("restores an older version as a new draft, the published row left to the store", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        await post(`${id}/publish`, { mostra_base_version: 1 }, headers)
        await post(id, { title: "Bean soup", mostra_base_version: 2 }, headers)
        const first = (
          await api.get(
            `/admin/cms/collections/post/documents/${id}/versions`,
            headers
          )
        ).data.versions.at(-1)

        const restored = await post(
          `${id}/versions/${first.id}/restore`,
          { mostra_base_version: 3 },
          headers
        )
        const stale = await post(
          `${id}/versions/${first.id}/restore`,
          { mostra_base_version: 3 },
          headers
        )
        const [newest] = (
          await api.get(
            `/admin/cms/collections/post/documents/${id}/versions`,
            headers
          )
        ).data.versions

        expect(restored.data.document).toMatchObject({
          title: "Bean stew",
          mostra_has_unpublished_changes: true,
        })
        expect(restored.data.latest_version).toMatchObject({
          version: 4,
          status: DocumentStatus.DRAFT,
          snapshot: expect.objectContaining({ title: "Bean stew" }),
        })
        expect(newest).toMatchObject({
          change_type: DocumentUpdateAction.RESTORE,
          restored_from: 1,
          changed_fields: ["title"],
        })
        expect(stale.status).toBe(400)
      })

      it("discards a draft back to the published version, and refuses a draft never published", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        const neverPublished = await post(
          `${id}/discard`,
          { mostra_base_version: 1 },
          headers
        )
        await post(`${id}/publish`, { mostra_base_version: 1 }, headers)
        await post(id, { title: "Bean soup", mostra_base_version: 2 }, headers)

        const discarded = await post(
          `${id}/discard`,
          { mostra_base_version: 3 },
          headers
        )
        const saved = await post(
          id,
          { notes: "Boil", mostra_base_version: 2 },
          headers
        )

        expect(neverPublished.status).toBe(400)
        expect(discarded.data.document.mostra_has_unpublished_changes).toBe(
          false
        )
        expect(discarded.data.latest_version).toMatchObject({
          version: 2,
          status: DocumentStatus.PUBLISHED,
          snapshot: expect.objectContaining({ title: "Bean stew" }),
        })
        expect(saved.data.latest_version.version).toBe(4)
      })

      it("answers 404 for a version of another document", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)
        const other = await createPost(headers, {
          title: "Pie",
          notes: "Bake",
        })
        const [version] = (
          await api.get(
            `/admin/cms/collections/post/documents/${other}/versions`,
            headers
          )
        ).data.versions

        const { response } = await api
          .get(
            `/admin/cms/collections/post/documents/${id}/versions/${version.id}`,
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
      })

      it("deletes a document's versions with it", async () => {
        const headers = await createAdminHeaders(getContainer())
        const id = await createPost(headers)

        await api.delete(`/admin/cms/collections/post/documents/${id}`, headers)

        const versions = await getContainer()
          .resolve<CmsModuleService>(CMS_MODULE)
          .listMostraCmsVersions({ collection: "post", document_id: id })

        expect(versions).toEqual([])
      })
    })

    describe("validateCmsTakenValueWorkflow", () => {
      it("suggests the first free suffixed form of a taken slug", async () => {
        await content.createTestPosts([
          { slug: "soup", notes: "Simmer" },
          { slug: "soup-2", notes: "Boil" },
        ])

        const { result } = await validateCmsTakenValueWorkflow(getContainer()).run(
          {
            input: { collection: "post", column: "slug", value: "soup" },
          }
        )

        expect(result).toEqual({ taken: true, suggestion: "soup-3" })
      })

      it("tells a value of a column without a unique index free", async () => {
        await content.createTestPosts([{ title: "Soup", notes: "Simmer" }])

        const { result } = await validateCmsTakenValueWorkflow(getContainer()).run(
          {
            input: { collection: "post", column: "notes", value: "Simmer" },
          }
        )

        expect(result).toEqual({ taken: false })
      })
    })

    describe("GET /admin/cms/collections/:collection/taken-values", () => {
      it("tells a taken slug, with its first free suffixed form", async () => {
        await content.createTestPosts([
          { slug: "soup", notes: "Simmer" },
          { slug: "soup-2", notes: "Boil" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/taken-values?column=slug&value=soup",
          headers
        )

        expect(response.data).toEqual({ taken: true, suggestion: "soup-3" })
      })

      it("tells the edited document's own slug free", async () => {
        const [post] = await content.createTestPosts([
          { slug: "soup", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          `/admin/cms/collections/post/taken-values?column=slug&value=soup&id=${post.id}`,
          headers
        )

        expect(response.data).toEqual({ taken: false })
      })

      it("tells a free slug, with no suggestion", async () => {
        await content.createTestPosts([{ slug: "soup", notes: "Simmer" }])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/taken-values?column=slug&value=stew",
          headers
        )

        expect(response.data).toEqual({ taken: false })
      })

      it("tells the slug of a soft-deleted document free", async () => {
        const [removed] = await content.createTestPosts([
          { slug: "soup", notes: "Simmer" },
        ])
        await content.softDeleteTestPosts([removed.id])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get(
          "/admin/cms/collections/post/taken-values?column=slug&value=soup",
          headers
        )

        expect(response.data).toEqual({ taken: false })
      })

      it("answers 400 without a value", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .get("/admin/cms/collections/post/taken-values?column=slug", headers)
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(400)
      })

      it("answers 404 for an unknown collection", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .get(
            "/admin/cms/collections/nope/taken-values?column=slug&value=soup",
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .get("/admin/cms/collections/post/taken-values?column=slug&value=a")
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("POST /admin/cms/collections/:collection/validate", () => {
      it("answers every problem a save would meet, without writing", async () => {
        await content.createTestPosts([{ slug: "soup", notes: "Simmer" }])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          "/admin/cms/collections/post/validate",
          { title: "ab", slug: "soup", reading_time: "four" },
          headers
        )

        expect(response.status).toBe(200)
        expect(response.data.errors).toEqual(
          expect.arrayContaining([
            { path: "title", message: "Use at least 3 characters" },
            { path: "notes", message: "Required" },
            expect.objectContaining({ path: "reading_time" }),
            { path: "slug", message: '"soup" is used by another document' },
          ])
        )

        const [, count] = await content.listAndCountTestPosts()

        expect(count).toBe(4)
      })

      it("does not count the edited document's own slug as taken", async () => {
        const [post] = await content.createTestPosts([
          { slug: "soup", notes: "Simmer" },
        ])
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          `/admin/cms/collections/post/validate?id=${post.id}`,
          { title: "Soup", slug: "soup", notes: "Simmer" },
          headers
        )

        expect(response.data).toEqual({ errors: [] })
      })

      it("leaves the taken values of a published document's draft to the publish, as its save does", async () => {
        const [, post] = await content.createTestPosts([
          { slug: "soup", notes: "Boil" },
          {
            title: "Bean stew",
            slug: "bean-stew",
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
          },
        ])
        const headers = await createAdminHeaders(getContainer())
        const validated = await api.post(
          `/admin/cms/collections/post/validate?id=${post.id}`,
          { slug: "soup" },
          headers
        )
        const saved = await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { slug: "soup" },
          headers
        )

        expect(validated.data).toEqual({ errors: [] })
        expect(saved.status).toBe(200)
      })

      it("answers 404 for an id that names no document", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post(
            "/admin/cms/collections/post/validate?id=tpost_unknown",
            { title: "Soup", notes: "Simmer" },
            headers
          )
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
        expect(response.data.message).toBe(
          'Document "tpost_unknown" was not found in collection "post"'
        )
      })

      it("checks the body over the latest version, not over the published row", async () => {
        // A title shorter than the config takes now, as a row stored before the rule has.
        const [post] = await content.createTestPosts([
          {
            title: "ab",
            notes: "Simmer",
            mostra_status: DocumentStatus.PUBLISHED,
          },
        ])
        const headers = await createAdminHeaders(getContainer())

        /**
         * Validates the reading_time alone, whose scope has the title too.
         *
         * @returns The errors.
         */
        const validateReadingTime = async () =>
          (
            await api.post(
              `/admin/cms/collections/post/validate?id=${post.id}`,
              { reading_time: 4 },
              headers
            )
          ).data.errors

        const overRow = await validateReadingTime()
        await api.post(
          `/admin/cms/collections/post/documents/${post.id}`,
          { title: "Bean stew" },
          headers
        )
        const overVersion = await validateReadingTime()

        expect(overRow).toEqual([
          { path: "title", message: "Use at least 3 characters" },
        ])
        expect((await content.retrieveTestPost(post.id)).title).toBe("ab")
        expect(overVersion).toEqual([])
      })

      it("answers a control character at its field", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          "/admin/cms/collections/post/validate",
          { title: "Bean\u000bstew", notes: "Simmer\r\nslowly" },
          headers
        )

        expect(response.data).toEqual({
          errors: [
            {
              path: "title",
              message: "Remove the control characters from this text",
            },
          ],
        })
      })

      it("answers no errors for a document a save would take", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.post(
          "/admin/cms/collections/post/validate",
          { title: "Bean stew", notes: "Simmer" },
          headers
        )

        expect(response.data).toEqual({ errors: [] })
      })

      it("answers 404 for an unknown collection", async () => {
        const headers = await createAdminHeaders(getContainer())
        const { response } = await api
          .post("/admin/cms/collections/nope/validate", {}, headers)
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(404)
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .post("/admin/cms/collections/post/validate", {})
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })
  },
})
